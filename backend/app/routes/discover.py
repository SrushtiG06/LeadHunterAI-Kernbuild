from concurrent.futures import ThreadPoolExecutor
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import DiscoverRequest, Lead, LeadCreate, ResearchResult
from app.ratelimit import rate_limit
from app.services.ai_research import research_company
from app.services.discovery import DiscoveryError, host_of, search_places
from app.services.lead_repo import LeadRepository
from app.services.scoring import score_parts, total
from app.services.settings_repo import get_weights

limit_discover = rate_limit("discover", "DISCOVER_RATE_LIMIT_PER_HOUR", 6)
router = APIRouter(prefix="/discover", tags=["discover"], dependencies=[Depends(current_user), Depends(limit_discover)])


def _research(place: dict) -> Optional[ResearchResult]:
    try:
        return research_company(place["website"])
    except Exception:
        return None


@router.post("", response_model=list[Lead], status_code=201)
def discover(payload: DiscoverRequest, db: Session = Depends(get_db)):
    """Search for companies, research each website, score them and save them as new leads."""
    try:
        places = search_places(payload.industry, payload.location, payload.limit)
    except DiscoveryError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    leads = LeadRepository(db)
    known = {host_of(w) for w in leads.websites()}
    fresh = []
    for place in places:
        host = host_of(place["website"])
        if host and host not in known:
            known.add(host)
            fresh.append(place)
    fresh = fresh[: payload.limit]

    with ThreadPoolExecutor(max_workers=5) as pool:
        findings = list(pool.map(_research, fresh))

    weights, created = get_weights(db), []
    for place, found in zip(fresh, findings):
        data = LeadCreate(
            company_name=place["title"][:200], website=place["website"],
            industry=(found.industry if found and found.industry else payload.industry), location=payload.location,
            size="Unknown", summary=found.summary if found else "",
            founder_name=found.founder_name if found else "", founder_role=found.founder_role if found else "",
            contact_email=found.contact_email if found else "", opportunities=found.opportunities if found else [],
        )
        data.score = total(score_parts(data, weights))
        created.append(leads.create(data))
    return created
