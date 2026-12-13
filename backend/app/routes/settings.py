from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.services.lead_repo import LeadRepository
from app.services.scoring import DEFAULT_WEIGHTS, score_parts, total
from app.services.settings_repo import get_weights, save_weights

router = APIRouter(prefix="/settings", tags=["settings"], dependencies=[Depends(current_user)])


@router.get("/scoring", response_model=dict[str, int])
def read_scoring(db: Session = Depends(get_db)):
    return get_weights(db)


@router.put("/scoring", response_model=dict[str, int])
def write_scoring(weights: dict[str, int], db: Session = Depends(get_db)):
    if set(weights) != set(DEFAULT_WEIGHTS) or any(v < 0 for v in weights.values()) or sum(weights.values()) != 100:
        raise HTTPException(status_code=422, detail="Weights must cover every factor and add up to 100")
    return save_weights(db, weights)


@router.post("/scoring/rescore")
def rescore_all(db: Session = Depends(get_db)) -> dict[str, int]:
    weights, leads = get_weights(db), LeadRepository(db)
    rows = leads.all()
    for row in rows:
        leads.update(row, score=total(score_parts(row, weights)))
    return {"updated": len(rows)}
