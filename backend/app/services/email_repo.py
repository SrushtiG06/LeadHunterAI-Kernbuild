import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.orm import EmailORM


class EmailRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, lead_id: Optional[str] = None) -> list[EmailORM]:
        stmt = select(EmailORM).order_by(EmailORM.created_at.desc())
        if lead_id:
            stmt = stmt.where(EmailORM.lead_id == lead_id)
        return list(self.db.scalars(stmt))

    def latest_for_lead(self, lead_id: str) -> Optional[EmailORM]:
        stmt = (
            select(EmailORM)
            .where(EmailORM.lead_id == lead_id)
            .order_by(EmailORM.created_at.desc(), EmailORM.id.desc())
            .limit(1)
        )
        return self.db.scalar(stmt)

    def replace_generated_draft(self, lead_id: str, subject: str, body: str) -> EmailORM:
        drafts = list(self.db.scalars(
            select(EmailORM)
            .where(EmailORM.lead_id == lead_id, EmailORM.sent.is_(False))
            .order_by(EmailORM.created_at.desc(), EmailORM.id.desc())
        ))
        now = datetime.now(timezone.utc).isoformat(timespec="microseconds")
        if drafts:
            current, *older = drafts
            current.subject = subject
            current.body = body
            current.created_at = now
            if older:
                self.db.execute(delete(EmailORM).where(EmailORM.id.in_([draft.id for draft in older])))
            self.db.commit()
            self.db.refresh(current)
            return current
        return self.create(lead_id, subject, body)

    def get(self, email_id: str) -> Optional[EmailORM]:
        return self.db.get(EmailORM, email_id)

    def create(self, lead_id: str, subject: str, body: str) -> EmailORM:
        row = EmailORM(id=uuid.uuid4().hex[:8], lead_id=lead_id, subject=subject, body=body, sent=False,
                       created_at=datetime.now(timezone.utc).isoformat(timespec="microseconds"))
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return row

    def update(self, row: EmailORM, **fields) -> EmailORM:
        for key, value in fields.items():
            setattr(row, key, value)
        self.db.commit()
        return row

    def delete(self, row: EmailORM) -> None:
        self.db.delete(row)
        self.db.commit()
