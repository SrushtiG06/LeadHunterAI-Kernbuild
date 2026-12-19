from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models.lead import DiscoverRequest, Lead, LeadCreate
from app.ratelimit import rate_limit
from app.services.discovery import DiscoveryError, host_of, search_places
from app.services.lead_repo import LeadRepository
from app.services.scoring import score_parts, total
from app.services.settings_repo import get_weights

limit_discover = rate_limit("discover", "DISCOVER_RATE_LIMIT_PER_HOUR", 6)
router = APIRouter(prefix="/discover", tags=["discover"], dependencies=[Depends(current_user), Depends(limit_discover)])


@router.post("", response_model=list[Lead], status_code=201)
def discover(payload: DiscoverRequest, db: Session = Depends(get_db)):
    """Search for companies, score the search results, and save them as new leads."""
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

    weights, new_leads = get_weights(db), []
    for place in fresh:
        data = LeadCreate(
            company_name=place["title"][:200], website=place["website"],
            industry=str(place.get("category") or place.get("type") or payload.industry)[:100],
            location=str(place.get("address") or payload.location)[:100],
            size="Unknown",
            summary=str(place.get("snippet") or place.get("description") or "")[:2000],
        )
        data.score = total(score_parts(data, weights))
        new_leads.append(data)
    return leads.create_many(new_leads)
