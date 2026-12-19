from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import Email, EmailUpdate
from app.services.email_repo import EmailRepository
from app.services.email_sender import EmailSendError, send_email

router = APIRouter(prefix="/emails", tags=["emails"], dependencies=[Depends(current_user)])


def repo(db: Session = Depends(get_db)) -> EmailRepository:
    return EmailRepository(db)


@router.get("", response_model=list[Email])
def list_emails(lead_id: Optional[str] = None, emails: EmailRepository = Depends(repo)):
    return emails.list(lead_id)


@router.patch("/{email_id}", response_model=Email)
def update_email(email_id: str, payload: EmailUpdate, emails: EmailRepository = Depends(repo)):
    row = emails.get(email_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Email not found")
    return emails.update(row, **payload.model_dump(exclude_none=True))


@router.delete("/{email_id}", status_code=204)
def delete_email(email_id: str, emails: EmailRepository = Depends(repo)):
    row = emails.get(email_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Email not found")
    emails.delete(row)
    return Response(status_code=204)


@router.post("/{email_id}/send", response_model=Email)
def send_saved_email(email_id: str, emails: EmailRepository = Depends(repo)):
    row = emails.get(email_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Email not found")
    if row.sent:
        raise HTTPException(status_code=409, detail="This email has already been sent")
    if not row.lead or not row.lead.contact_email:
        raise HTTPException(status_code=422, detail="Add a contact email to this lead before sending")
    try:
        send_email(row.lead.contact_email, row.subject, row.body)
    except EmailSendError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    row.lead.status = "Contacted"
    return emails.update(row, sent=True)
