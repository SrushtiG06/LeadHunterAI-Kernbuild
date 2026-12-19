from __future__ import annotations

import uuid
from datetime import date
from typing import Optional

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.models.lead import LeadCreate
from app.models.orm import EmailORM, LeadORM


class LeadRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, q: Optional[str] = None, status: Optional[str] = None, limit: int = 200, offset: int = 0):
        stmt = select(LeadORM)
        if status:
            stmt = stmt.where(LeadORM.status == status)
        if q:
            like = f"%{q}%"
            stmt = stmt.where(or_(LeadORM.company_name.ilike(like), LeadORM.industry.ilike(like), LeadORM.location.ilike(like)))
        count = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows = self.db.scalars(stmt.order_by(LeadORM.created_at.desc(), LeadORM.score.desc()).limit(limit).offset(offset))
        return list(rows), count

    def recent(self, limit: int = 500) -> list[LeadORM]:
        stmt = select(LeadORM).order_by(LeadORM.created_at.desc(), LeadORM.score.desc()).limit(limit)
        return list(self.db.scalars(stmt))

    def all(self) -> list[LeadORM]:
        return list(self.db.scalars(select(LeadORM)))

    def websites(self) -> list[str]:
        return list(self.db.scalars(select(LeadORM.website)))

    def get(self, lead_id: str) -> Optional[LeadORM]:
        return self.db.get(LeadORM, lead_id)

    def create(self, data: LeadCreate) -> LeadORM:
        row = LeadORM(id=uuid.uuid4().hex[:8], created_at=date.today().isoformat(), **data.model_dump())
        self.db.add(row)
        self.db.commit()
        return row

    def create_many(self, items: list[LeadCreate]) -> list[LeadORM]:
        if not items:
            return []
        rows = [
            LeadORM(id=uuid.uuid4().hex[:8], created_at=date.today().isoformat(), **item.model_dump())
            for item in items
        ]
        self.db.add_all(rows)
        self.db.commit()
        return rows

    def update(self, row: LeadORM, **fields) -> LeadORM:
        for key, value in fields.items():
            setattr(row, key, value)
        self.db.commit()
        return row

    def delete_many(self, lead_ids: list[str]) -> int:
        existing_ids = list(self.db.scalars(select(LeadORM.id).where(LeadORM.id.in_(list(dict.fromkeys(lead_ids))))))
        if not existing_ids:
            return 0
        self.db.execute(delete(EmailORM).where(EmailORM.lead_id.in_(existing_ids)))
        result = self.db.execute(delete(LeadORM).where(LeadORM.id.in_(existing_ids)))
        self.db.commit()
        return result.rowcount if result.rowcount is not None and result.rowcount >= 0 else len(existing_ids)