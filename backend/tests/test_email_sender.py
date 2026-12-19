import pytest

from app.services.email_sender import EmailSendError, send_email


def test_send_email_uses_configured_smtp(monkeypatch):
    captured = {}

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            captured.update(host=host, port=port, timeout=timeout)

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def ehlo(self):
            pass

        def starttls(self, context):
            captured["tls"] = True

        def login(self, username, password):
            captured["login"] = (username, password)

        def send_message(self, message):
            captured["message"] = message
            return {}

    monkeypatch.setenv("SMTP_USERNAME", "team@gmail.com")
    monkeypatch.setenv("SMTP_APP_PASSWORD", "abcd efgh")
    monkeypatch.setenv("SMTP_FROM", "LeadHunter <team@gmail.com>")
    monkeypatch.setattr("app.services.email_sender.smtplib.SMTP", FakeSMTP)

    send_email("founder@example.com", "Hello", "A note")

    assert captured["host"] == "smtp.gmail.com" and captured["port"] == 587
    assert captured["login"] == ("team@gmail.com", "abcdefgh")
    assert captured["message"]["To"] == "founder@example.com"
    assert captured["message"]["From"] == "LeadHunter <team@gmail.com>"
    assert captured["tls"] is True


def test_send_email_requires_gmail_credentials(monkeypatch):
    monkeypatch.delenv("SMTP_USERNAME", raising=False)
    monkeypatch.delenv("SMTP_APP_PASSWORD", raising=False)

    with pytest.raises(EmailSendError, match="not configured"):
        send_email("founder@example.com", "Hello", "A note")


@pytest.mark.parametrize("subject,body", [("Hello\nBcc: other@example.com", "A note"), ("Hello", " ")])
def test_send_email_rejects_invalid_content(monkeypatch, subject, body):
    monkeypatch.setenv("SMTP_USERNAME", "team@gmail.com")
    monkeypatch.setenv("SMTP_APP_PASSWORD", "app-password")

    with pytest.raises(EmailSendError):
        send_email("founder@example.com", subject, body)
