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
        res = httpx.post("https://google.serper.dev/places", timeout=httpx.Timeout(6, connect=3),
                         headers={"X-API-KEY": key, "Content-Type": "application/json"},
                         json={"q": f"{industry} in {location}", "num": min(limit * 3, 20)})
        res.raise_for_status()
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 401:
            raise DiscoveryError("Serper returned HTTP 401 and did not accept SERPER_API_KEY. Copy an active key from your Serper account.") from exc
        if status == 403:
            raise DiscoveryError("Serper returned HTTP 403 and denied access. Check that your Serper account and API access are active.") from exc
        if status == 429:
            raise DiscoveryError("Serper's request limit or account quota has been reached. Try again later or check your Serper account.") from exc
        if status >= 500:
            raise DiscoveryError(f"Serper is temporarily unavailable (HTTP {status}). Try again later.") from exc
        raise DiscoveryError(f"Serper returned an unexpected HTTP {status} response.") from exc
    except httpx.RequestError as exc:
        raise DiscoveryError("Could not connect to Serper. Check the server's internet connection and try again.") from exc
    return [p for p in res.json().get("places", []) if p.get("website") and p.get("title")]
