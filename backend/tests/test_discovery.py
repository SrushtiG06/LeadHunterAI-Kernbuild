import httpx
import pytest

from app.services.discovery import DiscoveryError, search_places


@pytest.mark.parametrize(
    ("status", "message"),
    [
        (401, "rejected"),
        (403, "rejected"),
        (429, "quota"),
        (503, "temporarily unavailable"),
    ],
)
def test_search_places_reports_provider_status(monkeypatch, status, message):
    monkeypatch.setenv("SERPER_API_KEY", "test-key")
    response = httpx.Response(
        status,
        request=httpx.Request("POST", "https://google.serper.dev/places"),
    )
    monkeypatch.setattr("app.services.discovery.httpx.post", lambda *args, **kwargs: response)

    with pytest.raises(DiscoveryError, match=message):
        search_places("dentists", "Pune", 5)


def test_search_places_reports_connection_failure(monkeypatch):
    monkeypatch.setenv("SERPER_API_KEY", "test-key")

    def fail_request(*args, **kwargs):
        request = httpx.Request("POST", "https://google.serper.dev/places")
        raise httpx.ConnectError("connection refused", request=request)

    monkeypatch.setattr("app.services.discovery.httpx.post", fail_request)

    with pytest.raises(DiscoveryError, match="internet connection"):
        search_places("dentists", "Pune", 5)
