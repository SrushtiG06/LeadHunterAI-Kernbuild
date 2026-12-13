from sqlalchemy.orm import Session

from app.models.orm import SettingORM
from app.services.scoring import DEFAULT_WEIGHTS

KEY = "scoring_weights"


def get_weights(db: Session) -> dict[str, int]:
    row = db.get(SettingORM, KEY)
    return {**DEFAULT_WEIGHTS, **(row.value if row else {})}


def save_weights(db: Session, weights: dict[str, int]) -> dict[str, int]:
    row = db.get(SettingORM, KEY)
    if row:
        row.value = weights
    else:
        db.add(SettingORM(key=KEY, value=weights))
    db.commit()
    return weights
