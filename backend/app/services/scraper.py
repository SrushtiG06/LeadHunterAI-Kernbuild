"""Fetches a company website. Because the URL comes from a user, every hop is checked to be a public address (SSRF guard)."""
import ipaddress
import json
import re
import socket
from dataclasses import dataclass, field
from urllib.parse import urldefrag, urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
MAX_REDIRECTS = 3
MAX_PAGES = 3
MAX_PAGE_TEXT = 4500
RESEARCH_LINKS = {
    "about": 8, "company": 7, "team": 7, "leadership": 7, "founder": 7,
    "who we are": 6, "our story": 5, "contact": 6, "service": 4, "product": 4, "solution": 4,
}


class ScrapeError(Exception):
    pass


@dataclass
class PageData:
    url: str
    title: str = ""
    site_name: str = ""
    description: str = ""
    headings: list[str] = field(default_factory=list)
    text: str = ""
    emails: list[str] = field(default_factory=list)
    industry: str = ""
    location: str = ""
    founder_name: str = ""
    founder_role: str = ""


def normalize_url(raw: str) -> str:
    raw = raw.strip()
    return raw if raw.startswith(("http://", "https://")) else f"https://{raw}"


def assert_public(url: str) -> None:
    host = urlparse(url).hostname
    if not host:
        raise ScrapeError("That doesn't look like a valid website address")
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        raise ScrapeError("Could not find that website")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ScrapeError("Only public websites can be researched")


def _host(url: str) -> str:
    return (urlparse(url).hostname or "").removeprefix("www.").lower()


def _schema_text(value) -> str:
    if isinstance(value, dict):
        value = value.get("name") or value.get("@id") or ""
    return str(value).strip() if value else ""


def _structured_business(soup: BeautifulSoup) -> dict[str, str]:
    result: dict[str, str] = {}

    def visit(value) -> None:
        if isinstance(value, list):
            for item in value:
                visit(item)
            return
        if not isinstance(value, dict):
            return

        schema_type = value.get("@type", "")
        types = schema_type if isinstance(schema_type, list) else [schema_type]
        if any(
            any(term in str(item).lower() for term in (
                "organization", "business", "corporation", "dentist", "physician", "medicalclinic",
                "restaurant", "store", "school", "university", "realestateagent", "lawfirm",
            ))
            for item in types
        ):
            for key in ("name", "description", "industry", "email"):
                item = value.get(key)
                if isinstance(item, str) and item.strip():
                    result.setdefault(key, item.strip())
            address = value.get("address")
            if isinstance(address, dict):
                location = ", ".join(
                    _schema_text(address[key])
                    for key in ("addressLocality", "addressRegion", "addressCountry")
                    if _schema_text(address.get(key))
                )
                if location:
                    result.setdefault("location", location)
            founder = value.get("founder")
            founders = founder if isinstance(founder, list) else [founder]
            for person in founders:
                if isinstance(person, dict):
                    if person.get("name"):
                        result.setdefault("founder_name", str(person["name"]).strip())
                    if person.get("jobTitle"):
                        result.setdefault("founder_role", str(person["jobTitle"]).strip())
                elif isinstance(person, str) and person.strip():
                    result.setdefault("founder_name", person.strip())

        for item in value.values():
            if isinstance(item, (list, dict)):
                visit(item)

    for script in soup.select('script[type="application/ld+json"]'):
        try:
            visit(json.loads(script.string or script.get_text()))
        except (json.JSONDecodeError, TypeError):
            continue
    return result


def _fetch(client: httpx.Client, raw_url: str) -> tuple[str, httpx.Response]:
    url = raw_url
    for _ in range(MAX_REDIRECTS + 1):
        assert_public(url)
        response = client.get(url)
        if response.is_redirect and response.headers.get("location"):
            url = urljoin(url, response.headers["location"])
            continue
        return url, response
    raise ScrapeError("Too many redirects")


def _page_details(url: str, html: str) -> PageData:
    soup = BeautifulSoup(html[:500_000], "html.parser")
    structured = _structured_business(soup)
    emails = {a["href"][7:].split("?")[0] for a in soup.select('a[href^="mailto:"]')}
    if structured.get("email"):
        emails.add(structured["email"].removeprefix("mailto:"))
    for tag in soup(["script", "style", "noscript", "svg", "nav", "footer", "form"]):
        tag.decompose()
    content = soup.find("main") or soup.find("article") or soup.body or soup
    if content is not soup:
        for tag in content(["nav", "footer", "form"]):
            tag.decompose()
    meta = soup.find("meta", attrs={"name": "description"})
    og_description = soup.find("meta", attrs={"property": "og:description"})
    site_name = soup.find("meta", attrs={"property": "og:site_name"})
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    text_parts = []
    for node in content.select("h1, h2, h3, p, li, a, img[alt]"):
        value = node.get("alt", "").strip() if node.name == "img" else " ".join(node.stripped_strings)
        if node.name == "img" and value.lower() in {"image", "banner image", "image slider", "logo"}:
            continue
        if value and value not in text_parts:
            text_parts.append(value)
    text = " ".join(text_parts) or " ".join(content.stripped_strings)
    emails |= set(EMAIL_RE.findall(text))
    return PageData(
        url=url,
        title=title,
        site_name=site_name.get("content", "").strip() if site_name else structured.get("name", ""),
        description=(meta.get("content", "") if meta else og_description.get("content", "") if og_description else structured.get("description", "")).strip(),
        headings=[h.get_text(" ", strip=True) for h in content.select("h1, h2, h3")][:12],
        text=text[:MAX_PAGE_TEXT],
        emails=sorted(e for e in emails if not e.lower().endswith((".png", ".jpg", ".webp")))[:5],
        industry=structured.get("industry", ""),
        location=structured.get("location", ""),
        founder_name=structured.get("founder_name", ""),
        founder_role=structured.get("founder_role", ""),
    )


def _research_links(homepage_url: str, html: str, limit: int) -> list[str]:
    soup = BeautifulSoup(html[:500_000], "html.parser")
    ranked: dict[str, int] = {}
    for link in soup.select("a[href]"):
        target = urldefrag(urljoin(homepage_url, link["href"]))[0]
        parsed = urlparse(target)
        if parsed.scheme not in ("http", "https") or _host(target) != _host(homepage_url):
            continue
        searchable = f"{parsed.path} {link.get_text(' ', strip=True)}".lower()
        score = sum(weight for keyword, weight in RESEARCH_LINKS.items() if keyword in searchable)
        if score:
            ranked[target] = max(score, ranked.get(target, 0))
    return [url for url, _ in sorted(ranked.items(), key=lambda item: (-item[1], item[0]))[:limit]]


def scrape(raw_url: str, timeout: float = 10, max_pages: int = MAX_PAGES) -> PageData:
    url = normalize_url(raw_url)
    headers = {"User-Agent": "LeadHunterBot/0.1 (+internal research)"}
    page_limit = max(1, min(max_pages, MAX_PAGES))
    try:
        with httpx.Client(timeout=timeout, follow_redirects=False, headers=headers) as client:
            url, res = _fetch(client, url)
            if res.status_code >= 400 or "html" not in res.headers.get("content-type", ""):
                raise ScrapeError("The website did not return a readable page")
            pages = [_page_details(url, res.text)]
            for page_url in _research_links(url, res.text, page_limit - 1):
                try:
                    fetched_url, page = _fetch(client, page_url)
                    if page.status_code < 400 and "html" in page.headers.get("content-type", ""):
                        pages.append(_page_details(fetched_url, page.text))
                except (httpx.HTTPError, ScrapeError):
                    continue
    except httpx.HTTPError:
        raise ScrapeError("The website could not be reached")
    home = pages[0]
    return PageData(
        url=home.url,
        title=home.title,
        site_name=home.site_name,
        description=home.description,
        headings=list(dict.fromkeys(h for page in pages for h in page.headings))[:20],
        text="\n".join(f"Page: {page.url}\n{page.text}" for page in pages)[:12_000],
        emails=list(dict.fromkeys(email for page in pages for email in page.emails))[:5],
        industry=next((page.industry for page in pages if page.industry), ""),
        location=next((page.location for page in pages if page.location), ""),
        founder_name=next((page.founder_name for page in pages if page.founder_name), ""),
        founder_role=next((page.founder_role for page in pages if page.founder_role), ""),
    )
