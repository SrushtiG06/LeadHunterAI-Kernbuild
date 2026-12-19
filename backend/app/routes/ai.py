from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import Email, Lead, ResearchRequest, ResearchResult
from app.ratelimit import rate_limit
from app.routes.leads import repo
from app.services.ai_research import research_company
from app.services.email_gen import generate_email
from app.services.email_repo import EmailRepository
from app.services.lead_repo import LeadRepository
from app.services.scoring import score_parts, total
from app.services.scraper import ScrapeError
from app.services.settings_repo import get_weights

limit_ai = rate_limit("ai", "AI_RATE_LIMIT_PER_HOUR", 30)
router = APIRouter(prefix="/ai", tags=["ai"], dependencies=[Depends(current_user), Depends(limit_ai)])


@router.post("/research", response_model=ResearchResult)
def research(payload: ResearchRequest):
    """Scrape a website and summarise it. Nothing is saved; the Add lead form uses this to pre-fill fields."""
    try:
        return research_company(payload.website)
    except ScrapeError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.post("/enrich/{lead_id}", response_model=Lead)
def enrich(lead_id: str, leads: LeadRepository = Depends(repo), db: Session = Depends(get_db)):
    """Re-research an existing lead's website and fill in what was found."""
    row = leads.get(lead_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    try:
        found = research_company(row.website)
    except ScrapeError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    leads.update(row, industry=found.industry or row.industry, summary=found.summary or row.summary, founder_name=found.founder_name or row.founder_name,
                 founder_role=found.founder_role or row.founder_role, contact_email=found.contact_email or row.contact_email,
                 opportunities=found.opportunities or row.opportunities)
    return leads.update(row, score=total(score_parts(row, get_weights(db))))


@router.post("/email/{lead_id}", response_model=Email, status_code=201)
def email(lead_id: str, leads: LeadRepository = Depends(repo), db: Session = Depends(get_db)):
    """Generate an outreach email, replacing its previous unsent draft."""
    row = leads.get(lead_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    emails = EmailRepository(db)
    draft = generate_email(row, emails.latest_for_lead(lead_id))
    return emails.replace_generated_draft(lead_id, draft.subject, draft.body)
