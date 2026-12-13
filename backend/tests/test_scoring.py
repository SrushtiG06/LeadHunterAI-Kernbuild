from types import SimpleNamespace

from app.services.scoring import DEFAULT_WEIGHTS, score_parts, total


def lead(**kw):
    base = dict(industry="Healthcare", size="51–200", contact_email="a@b.co", founder_name="Dr X",
                opportunities=["a", "b", "c"], summary="Clinic taking bookings by phone")
    return SimpleNamespace(**{**base, **kw})


def test_perfect_lead_scores_full_marks():
    assert total(score_parts(lead())) == 100


def test_missing_contact_details_lowers_score():
    assert total(score_parts(lead(contact_email="", founder_name=""))) == 80


def test_custom_weights_are_used():
    weights = {**DEFAULT_WEIGHTS, "industry": 0, "opportunities": 50}
    assert total(score_parts(lead(), weights)) == 100
