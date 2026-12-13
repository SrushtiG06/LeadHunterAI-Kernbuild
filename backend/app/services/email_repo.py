import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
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

    def get(self, email_id: str) -> Optional[EmailORM]:
        return self.db.get(EmailORM, email_id)

    def create(self, lead_id: str, subject: str, body: str) -> EmailORM:
        row = EmailORM(id=uuid.uuid4().hex[:8], lead_id=lead_id, subject=subject, body=body, sent=False,
                       created_at=datetime.now(timezone.utc).isoformat(timespec="seconds"))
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
