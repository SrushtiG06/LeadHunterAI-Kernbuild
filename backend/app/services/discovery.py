"""Finds real businesses via Serper.dev (Google Places results)."""
import os
from urllib.parse import urlparse

import httpx


class DiscoveryError(Exception):
    pass


def host_of(url: str) -> str:
    url = url.strip()
    host = urlparse(url if "://" in url else f"https://{url}").hostname or ""
    return host.removeprefix("www.").lower()


def search_places(industry: str, location: str, limit: int) -> list[dict]:
    key = os.getenv("SERPER_API_KEY")
    if not key:
        raise DiscoveryError("Lead discovery is not set up yet: add SERPER_API_KEY to backend/.env")
    try:
        res = httpx.post("https://google.serper.dev/places", timeout=20,
                         headers={"X-API-KEY": key, "Content-Type": "application/json"},
                         json={"q": f"{industry} in {location}", "num": min(limit * 3, 20)})
        res.raise_for_status()
    except httpx.HTTPError:
        raise DiscoveryError("The search service could not be reached. Check SERPER_API_KEY and try again")
    return [p for p in res.json().get("places", []) if p.get("website") and p.get("title")]
