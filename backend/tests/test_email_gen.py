from types import SimpleNamespace

from app.services.email_gen import PORTFOLIO_URL, generate_email


def test_email_generation_uses_short_timeout_without_retries(monkeypatch):
    settings = {}

    def no_ai_response(*args, **kwargs):
        settings.update(kwargs)
        return None

    monkeypatch.setattr("app.services.email_gen.ask_json", no_ai_response)
    lead = SimpleNamespace(
        company_name="Acme",
        industry="Healthcare",
        location="Pune",
        summary="Dental clinic",
        founder_name="Dr Acme",
        founder_role="Founder",
        opportunities=["Online booking"],
    )

    draft = generate_email(lead)

    assert settings["timeout"] == 3
    assert settings["max_retries"] == 0
    assert draft.subject and draft.body


def test_fallback_email_has_polite_salutation_and_four_body_lines(monkeypatch):
    monkeypatch.setattr("app.services.email_gen.ask_json", lambda *args, **kwargs: None)
    lead = SimpleNamespace(
        company_name="Acme",
        industry="Healthcare",
        location="Pune",
        summary="Dental clinic",
        founder_name="Dr Acme",
        founder_role="Founder",
        opportunities=["Online booking"],
    )

    draft = generate_email(lead)
    non_empty_lines = [line.strip() for line in draft.body.splitlines() if line.strip()]

    assert non_empty_lines[0] == "Dear Sir/Madam,"
    assert len(non_empty_lines[1:5]) == 4
    assert any(PORTFOLIO_URL in line for line in non_empty_lines[1:5])
    assert non_empty_lines[5:] == ["Yours sincerely,", "KernBuild Team"]


def test_email_generation_replaces_ai_draft_with_wrong_format(monkeypatch):
    monkeypatch.setattr(
        "app.services.email_gen.ask_json",
        lambda *args, **kwargs: {"subject": "Hello", "body": "Hi there, please call us."},
    )
    lead = SimpleNamespace(
        company_name="Acme",
        industry="Healthcare",
        location="Pune",
        summary="Dental clinic",
        founder_name="Dr Acme",
        founder_role="Founder",
        opportunities=["Online booking"],
    )

    draft = generate_email(lead)

    assert draft.subject != "Hello"
    assert draft.body.startswith("Dear Sir/Madam,\n\n")


def test_ai_email_must_include_portfolio_url(monkeypatch):
    monkeypatch.setattr(
        "app.services.email_gen.ask_json",
        lambda *args, **kwargs: {
            "subject": "Hello",
            "body": "Dear Sir/Madam,\n\nFirst line.\nSecond line.\nThird line.\nFourth line.\n\nYours sincerely,\nKernBuild Team",
        },
    )
    lead = SimpleNamespace(
        company_name="Acme",
        industry="Healthcare",
        location="Pune",
        summary="Dental clinic",
        founder_name="Dr Acme",
        founder_role="Founder",
        opportunities=["Online booking"],
    )

    draft = generate_email(lead)

    assert PORTFOLIO_URL in draft.body
