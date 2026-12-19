import os
from pathlib import Path

DB = Path("test_leadhunter.db")
DB.unlink(missing_ok=True)
os.environ.update(DATABASE_URL=f"sqlite:///./{DB}", AUTH_DISABLED="true")
os.environ.pop("OPENAI_API_KEY", None)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.database import engine  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        empty = c.get("/leads")
        assert empty.status_code == 200 and empty.json() == []
        fixtures = [
            ("Acme Dental", "acme-dental.example", "Healthcare"),
            ("Bright Smiles", "bright-smiles.example", "Healthcare"),
            ("Northwind Retail", "northwind-retail.example", "Retail"),
            ("Pune Learning", "pune-learning.example", "Education"),
            ("City Logistics", "city-logistics.example", "Logistics"),
            ("Urban Homes", "urban-homes.example", "Real Estate"),
        ]
        for company, website, industry in fixtures:
            response = c.post("/leads", json={
                "companyName": company,
                "website": website,
                "industry": industry,
                "location": "Pune",
                "size": "11–50",
            })
            assert response.status_code == 201
        yield c
    engine.dispose()
    DB.unlink(missing_ok=True)
