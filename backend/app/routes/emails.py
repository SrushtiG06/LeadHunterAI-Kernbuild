from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import Email, EmailUpdate
from app.services.email_repo import EmailRepository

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
