import httpx
import pytest

from app.models.lead import ResearchResult
from app.services.ai_research import research_company
from app.services.discovery import DiscoveryError, search_places
from app.services.scraper import PageData, scrape


@pytest.mark.parametrize(
    ("status", "message"),
    [
        (401, "HTTP 401"),
        (403, "HTTP 403"),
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


def test_discovery_research_skips_ai_and_uses_bounded_scrape_timeout(monkeypatch):
    observed = {}

    def fake_scrape(website, *, timeout, max_pages):
        observed["timeout"], observed["max_pages"] = timeout, max_pages
        return PageData(url=website, title="Example Dental", description="Dental clinic")

    def fail_if_called(*args, **kwargs):
        pytest.fail("bulk discovery should not wait for an AI request")

    monkeypatch.setattr("app.services.ai_research.scrape", fake_scrape)
    monkeypatch.setattr("app.services.ai_research.ask_json", fail_if_called)

    result = research_company("https://example.test", use_ai=False, scrape_timeout=5, max_pages=1)

    assert observed["timeout"] == 5
    assert observed["max_pages"] == 1
    assert result.source == "heuristic"


def test_website_research_bounds_scraping_and_ai_wait(monkeypatch):
    observed = {}

    def fake_scrape(website, *, timeout, max_pages):
        observed["scrape"] = (timeout, max_pages)
        return PageData(url=website, title="Example Dental", description="Dental clinic")

    def fake_ai(system, prompt, **kwargs):
        observed["ai"] = kwargs
        return None

    monkeypatch.setattr("app.services.ai_research.scrape", fake_scrape)
    monkeypatch.setattr("app.services.ai_research.ask_json", fake_ai)

    result = research_company("https://example.test")

    assert observed["scrape"] == (5, 2)
    assert observed["ai"] == {"max_tokens": 500, "timeout": 8, "max_retries": 0}
    assert result.source == "heuristic"


def test_website_research_uses_relevant_pages_and_factual_fallback(monkeypatch):
    pages = {
        "https://example.test": """
            <html><head><title>Acme Dental | Home</title>
            <meta property="og:site_name" content="Acme Dental">
            <meta name="description" content="Family dental care in Pune">
            <script type="application/ld+json">{"@type":["LocalBusiness","Dentist"],"name":"Acme Dental","industry":"Healthcare","address":{"@type":"PostalAddress","addressLocality":"Pune","addressRegion":"Maharashtra","addressCountry":"India"}}</script></head>
            <body><nav>Home Services Contact</nav><main><h1>Family dentistry</h1>
            <p>Dental clinic offering preventive and cosmetic care.</p></main>
            <a href="/about">About our team</a><a href="/contact">Contact us</a>
            <a href="https://other.example/about">Partner company</a></body></html>
        """,
        "https://example.test/contact": """
            <html><body><main><h1>Contact</h1>
            <a href="mailto:hello@example.test">Email our clinic</a>
            <p>Schedule an appointment with our dental team.</p></main></body></html>
        """,
        "https://example.test/about": """
            <html><body><main><h2>Our founder</h2>
            <p>Jane Doe - Founder</p></main></body></html>
        """,
    }

    class FakeResponse:
        status_code = 200
        headers = {"content-type": "text/html; charset=utf-8"}
        is_redirect = False

        def __init__(self, text):
            self.text = text

    class FakeClient:
        requested = []

        def __init__(self, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def get(self, url):
            self.requested.append(url)
            return FakeResponse(pages[url])

    FakeClient.requested = []
    monkeypatch.setattr("app.services.scraper.assert_public", lambda url: None)
    monkeypatch.setattr("app.services.scraper.httpx.Client", FakeClient)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    result = research_company("https://example.test")

    assert FakeClient.requested == [
        "https://example.test",
        "https://example.test/about",
        "https://example.test/contact",
    ]
    assert result.company_name == "Acme Dental"
    assert result.industry == "Healthcare"
    assert result.location == "Pune, Maharashtra, India"
    assert result.founder_name == "Jane Doe"
    assert result.founder_role == "Founder"
    assert result.contact_email == "hello@example.test"
    assert "Online appointment booking" in result.opportunities
    assert "Family dental care in Pune" in result.summary


def test_ai_research_fills_missing_fields_from_structured_site_data(monkeypatch):
    monkeypatch.setattr("app.services.ai_research.scrape", lambda website, **kwargs: PageData(
        url=website, site_name="Acme Dental", industry="Healthcare",
        location="Pune, Maharashtra, India", founder_name="Jane Doe", founder_role="Founder"))
    monkeypatch.setattr("app.services.ai_research.ask_json", lambda *args, **kwargs: {"summary": "Dental clinic in Pune."})

    result = research_company("https://example.test")

    assert result.industry == "Healthcare"
    assert result.location == "Pune, Maharashtra, India"
    assert result.founder_name == "Jane Doe"
    assert result.founder_role == "Founder"


def test_ai_research_rejects_fields_without_site_evidence(monkeypatch):
    monkeypatch.setattr("app.services.ai_research.scrape", lambda website, **kwargs: PageData(
        url=website, site_name="Nirmitee", text="Furniture, sofas, lamps and home decor for sale."))
    monkeypatch.setattr("app.services.ai_research.ask_json", lambda *args, **kwargs: {
        "industry": "Education",
        "location": "Pune, India",
        "founderName": "Unknown Founder",
        "founderRole": "CEO",
        "contactEmail": "guess@example.com",
    })

    result = research_company("https://nirmiteepune.com")

    assert result.industry == "Furniture & Home Decor"
    assert result.location == ""
    assert result.founder_name == ""
    assert result.founder_role == ""
    assert result.contact_email == ""


def test_ai_research_leaves_fields_blank_without_page_evidence(monkeypatch):
    monkeypatch.setattr("app.services.ai_research.scrape", lambda website, **kwargs: PageData(
        url=website, title="Business"))
    monkeypatch.setattr("app.services.ai_research.ask_json", lambda *args, **kwargs: {
        "industry": "Education", "location": "Pune", "founderName": "A Person", "founderRole": "CEO",
    })

    result = research_company("https://example.test")

    assert result.industry == ""
    assert result.location == ""
    assert result.summary == ""
    assert result.founder_name == ""
    assert result.founder_role == ""
    assert result.contact_email == ""
