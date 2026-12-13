import pytest

from app.models.lead import ResearchResult
from app.services.scraper import ScrapeError, assert_public

NEW = {"companyName": "Acme Dental", "website": "acme-dental.example", "industry": "Healthcare", "location": "Pune",
       "size": "11–50", "summary": "Books appointments by phone", "founderName": "Dr Acme", "contactEmail": "hi@acme.example",
       "opportunities": ["Booking app"]}


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_list_has_test_fixtures_and_total_header(client):
    res = client.get("/leads?limit=2")
    assert res.status_code == 200 and len(res.json()) <= 2
    assert int(res.headers["X-Total-Count"]) >= 6


def test_create_get_and_status_update(client):
    created = client.post("/leads", json=NEW).json()
    assert created["status"] == "New" and created["score"] > 0
    assert client.get(f"/leads/{created['id']}").json()["companyName"] == "Acme Dental"
    moved = client.patch(f"/leads/{created['id']}/status", json={"status": "Won"}).json()
    assert moved["status"] == "Won"
    parts = client.get(f"/leads/{created['id']}/score").json()["parts"]
    assert sum(p["max"] for p in parts) == 100


def test_missing_lead_is_404(client):
    assert client.get("/leads/nope").status_code == 404


def test_bulk_delete_removes_selected_lead_and_its_emails(client):
    leads = client.get("/leads?limit=2").json()
    lead_id, keep_id = leads[0]["id"], leads[1]["id"]
    email = client.post(f"/ai/email/{lead_id}").json()

    response = client.post("/leads/bulk-delete", json={"leadIds": [lead_id]})

    assert response.status_code == 200 and response.json() == {"deleted": 1}
    assert client.get(f"/leads/{lead_id}").status_code == 404
    assert client.get(f"/leads/{keep_id}").status_code == 200
    assert all(item["id"] != email["id"] for item in client.get("/emails").json())


def test_enrich_updates_researched_industry(client, monkeypatch):
    lead = client.post("/leads", json=NEW).json()
    monkeypatch.setattr("app.routes.ai.research_company", lambda website: ResearchResult(
        company_name="Acme Dental", website=website, industry="Dental care", summary="Updated summary", source="ai"))

    response = client.post(f"/ai/enrich/{lead['id']}")

    assert response.status_code == 200
    assert response.json()["industry"] == "Dental care"
    assert response.json()["summary"] == "Updated summary"


def test_scoring_weights_must_total_100(client):
    weights = client.get("/settings/scoring").json()
    bad = {**weights, "industry": weights["industry"] + 5}
    assert client.put("/settings/scoring", json=bad).status_code == 422
    assert client.put("/settings/scoring", json=weights).status_code == 200


def test_email_lifecycle(client):
    lead_id = client.get("/leads").json()[0]["id"]
    email = client.post(f"/ai/email/{lead_id}").json()
    assert email["subject"] and email["body"] and email["sent"] is False
    patched = client.patch(f"/emails/{email['id']}", json={"sent": True, "subject": "Hello"}).json()
    assert patched["sent"] is True and patched["subject"] == "Hello"
    assert any(e["id"] == email["id"] for e in client.get("/emails").json())
    assert client.delete(f"/emails/{email['id']}").status_code == 204


def test_discover_creates_scored_leads_and_skips_duplicates(client, monkeypatch):
    places = [{"title": "Bright Smiles", "website": "https://www.brightsmiles.example"},
              {"title": "Acme Dental Again", "website": "https://acme-dental.example/contact"}]
    monkeypatch.setattr("app.routes.discover.search_places", lambda *a: places)
    monkeypatch.setattr("app.routes.discover.research_company", lambda url: ResearchResult(
        website=url, industry="Healthcare", summary="Dental clinic", opportunities=["Booking app"], source="heuristic"))
    res = client.post("/discover", json={"industry": "dentists", "location": "Pune", "limit": 5})
    assert res.status_code == 201
    names = [l["companyName"] for l in res.json()]
    assert names == ["Bright Smiles"]  # the Acme site already exists as a lead


def test_discover_without_search_key_gives_clear_error(client, monkeypatch):
    monkeypatch.delenv("SERPER_API_KEY", raising=False)
    res = client.post("/discover", json={"industry": "dentists", "location": "Pune"})
    assert res.status_code == 503 and "SERPER_API_KEY" in res.json()["detail"]


@pytest.mark.parametrize("url", ["http://127.0.0.1", "http://localhost", "http://10.0.0.5"])
def test_private_addresses_are_rejected(url):
    with pytest.raises(ScrapeError):
        assert_public(url)
