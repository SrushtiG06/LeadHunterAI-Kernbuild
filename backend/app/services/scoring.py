"""Rule-based lead scoring (0-100). Each factor yields a 0-1 fraction that is multiplied by its weight.
Weights are editable in Settings and stored in the database; they must add up to 100."""
from app.models.lead import ScorePart

DEFAULT_WEIGHTS = {"industry": 20, "opportunities": 30, "size": 15, "contact": 20, "requirements": 15}
LABELS = {
    "industry": "Industry relevance",
    "opportunities": "Development opportunities",
    "size": "Company size",
    "contact": "Contact availability",
    "requirements": "Business requirements",
}
TARGET_INDUSTRIES = {"healthcare", "retail", "real estate", "education", "logistics", "food & beverage", "finance", "hospitality"}
NEED_WORDS = ("manual", "spreadsheet", "phone", "outdated", "whatsapp", "paper", "legacy", "google forms")
SIZE_FRACTION = {"1–10": 0.5, "11–50": 1.0, "51–200": 1.0, "201–500": 0.65, "500+": 0.4}


def fractions(lead) -> dict[str, float]:
    """`lead` is anything with the lead's fields (an ORM row or a LeadCreate)."""
    summary = (lead.summary or "").lower()
    return {
        "industry": 1.0 if lead.industry.lower() in TARGET_INDUSTRIES else 0.4,
        "opportunities": min(len(lead.opportunities or []), 3) / 3,
        "size": SIZE_FRACTION.get(lead.size, 0.5),
        "contact": (0.6 if lead.contact_email else 0) + (0.4 if lead.founder_name else 0),
        "requirements": 1.0 if any(w in summary for w in NEED_WORDS) else (0.35 if summary else 0),
    }


def score_parts(lead, weights: dict[str, int] = DEFAULT_WEIGHTS) -> list[ScorePart]:
    f = fractions(lead)
    return [ScorePart(key=k, label=LABELS[k], points=int(f[k] * weights[k] + 0.5), max=weights[k]) for k in DEFAULT_WEIGHTS]


def total(parts: list[ScorePart]) -> int:
    return min(100, sum(p.points for p in parts))
