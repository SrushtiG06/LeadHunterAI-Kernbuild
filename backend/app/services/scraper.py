"""Fetches a company website. Because the URL comes from a user, every hop is checked to be a public address (SSRF guard)."""
import ipaddress
import re
import socket
from dataclasses import dataclass, field
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
MAX_REDIRECTS = 3


class ScrapeError(Exception):
    pass


@dataclass
class PageData:
    url: str
    title: str = ""
    description: str = ""
    headings: list[str] = field(default_factory=list)
    text: str = ""
    emails: list[str] = field(default_factory=list)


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


def scrape(raw_url: str) -> PageData:
    url = normalize_url(raw_url)
    headers = {"User-Agent": "LeadHunterBot/0.1 (+internal research)"}
    try:
        with httpx.Client(timeout=10, follow_redirects=False, headers=headers) as client:
            for _ in range(MAX_REDIRECTS + 1):
                assert_public(url)
                res = client.get(url)
                if res.is_redirect and res.headers.get("location"):
                    url = urljoin(url, res.headers["location"])
                    continue
                break
            else:
                raise ScrapeError("Too many redirects")
    except httpx.HTTPError:
        raise ScrapeError("The website could not be reached")
    if res.status_code >= 400 or "html" not in res.headers.get("content-type", ""):
        raise ScrapeError("The website did not return a readable page")

    soup = BeautifulSoup(res.text[:500_000], "html.parser")
    emails = {a["href"][7:].split("?")[0] for a in soup.select('a[href^="mailto:"]')}
    for tag in soup(["script", "style", "noscript", "svg"]):
        tag.decompose()
    meta = soup.find("meta", attrs={"name": "description"})
    text = " ".join(soup.stripped_strings)
    emails |= set(EMAIL_RE.findall(text))
    return PageData(
        url=url,
        title=(soup.title.string or "").strip() if soup.title else "",
        description=(meta.get("content", "") if meta else "").strip(),
        headings=[h.get_text(" ", strip=True) for h in soup.select("h1, h2, h3")][:12],
        text=text[:6000],
        emails=sorted(e for e in emails if not e.lower().endswith((".png", ".jpg", ".webp")))[:5],
    )
