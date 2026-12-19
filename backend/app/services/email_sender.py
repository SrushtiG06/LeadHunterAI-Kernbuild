import os
import re
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import parseaddr


class EmailSendError(Exception):
    pass


def _address(value: str) -> str:
    if "\r" in value or "\n" in value:
        raise EmailSendError("The sender or lead does not have a valid email address.")
    address = parseaddr(value)[1]
    if not address or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", address):
        raise EmailSendError("The sender or lead does not have a valid email address.")
    return address


def send_email(recipient: str, subject: str, body: str) -> None:
    username = os.getenv("SMTP_USERNAME", "").strip()
    password = os.getenv("SMTP_APP_PASSWORD", "").replace(" ", "")
    if not username or not password:
        raise EmailSendError("Gmail sending is not configured. Set SMTP_USERNAME and SMTP_APP_PASSWORD on the backend.")

    sender_header = os.getenv("SMTP_FROM", username).strip()
    sender = _address(sender_header)
    recipient = _address(recipient)
    host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    if not subject.strip() or "\r" in subject or "\n" in subject:
        raise EmailSendError("The subject must be non-empty and cannot contain line breaks.")
    if not body.strip():
        raise EmailSendError("The email body cannot be empty.")
    try:
        port = int(os.getenv("SMTP_PORT", "587"))
    except ValueError as exc:
        raise EmailSendError("SMTP_PORT must be a valid port number.") from exc
    if not 1 <= port <= 65535:
        raise EmailSendError("SMTP_PORT must be between 1 and 65535.")

    message = EmailMessage()
    message["From"] = sender_header
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)

    try:
        with smtplib.SMTP(host, port, timeout=15) as client:
            client.ehlo()
            client.starttls(context=ssl.create_default_context())
            client.ehlo()
            client.login(username, password)
            refused = client.send_message(message)
            if refused:
                raise EmailSendError("Gmail rejected the lead's recipient address.")
    except smtplib.SMTPAuthenticationError as exc:
        raise EmailSendError("Gmail rejected the SMTP credentials. Check the Gmail App Password.") from exc
    except smtplib.SMTPRecipientsRefused as exc:
        raise EmailSendError("Gmail rejected the lead's recipient address.") from exc
    except (smtplib.SMTPException, OSError) as exc:
        raise EmailSendError("Gmail could not send the email. Check the SMTP settings and try again.") from exc
