from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import (
    BulkLeadDeleteRequest, BulkLeadDeleteResult, Lead, LeadCreate, LeadStatus, ScoreBreakdown, StatusUpdate,
)
from app.services.lead_repo import LeadRepository
from app.services.scoring import score_parts, total
from app.services.settings_repo import get_weights

router = APIRouter(prefix="/leads", tags=["leads"], dependencies=[Depends(current_user)])


def repo(db: Session = Depends(get_db)) -> LeadRepository:
    return LeadRepository(db)


@router.get("", response_model=list[Lead])
def list_leads(response: Response,
               q: Optional[str] = Query(None, description="Search name, industry or location"),
               status: Optional[LeadStatus] = None,
               limit: int = Query(200, ge=1, le=500), offset: int = Query(0, ge=0),
               leads: LeadRepository = Depends(repo)):
    rows, count = leads.list(q=q, status=status, limit=limit, offset=offset)
    response.headers["X-Total-Count"] = str(count)
    return rows


@router.post("", response_model=Lead, status_code=201)
def create_lead(payload: LeadCreate, leads: LeadRepository = Depends(repo), db: Session = Depends(get_db)):
    if payload.score == 0:
        payload.score = total(score_parts(payload, get_weights(db)))
    return leads.create(payload)


@router.post("/bulk-delete", response_model=BulkLeadDeleteResult)
def delete_leads(payload: BulkLeadDeleteRequest, leads: LeadRepository = Depends(repo)):
    deleted = leads.delete_many(payload.lead_ids)
    if not deleted:
        raise HTTPException(status_code=404, detail="None of the selected leads were found")
    return BulkLeadDeleteResult(deleted=deleted)


@router.get("/{lead_id}", response_model=Lead)
def get_lead(lead_id: str, leads: LeadRepository = Depends(repo)):
    row = leads.get(lead_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return row


@router.patch("/{lead_id}/status", response_model=Lead)
def update_status(lead_id: str, payload: StatusUpdate, leads: LeadRepository = Depends(repo)):
    row = leads.get(lead_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return leads.update(row, status=payload.status)


@router.get("/{lead_id}/score", response_model=ScoreBreakdown)
def lead_score(lead_id: str, leads: LeadRepository = Depends(repo), db: Session = Depends(get_db)):
    row = leads.get(lead_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    parts = score_parts(row, get_weights(db))
    return ScoreBreakdown(score=total(parts), parts=parts)
