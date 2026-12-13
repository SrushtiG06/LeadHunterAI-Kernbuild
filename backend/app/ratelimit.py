import os
import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException

from app.auth import current_user

_hits: dict[tuple[str, str], deque] = defaultdict(deque)


def rate_limit(name: str, env_var: str, default: int):
    """Per-user hourly limit (in memory, so per server process)."""
    def check(user: dict = Depends(current_user)) -> None:
        limit, now = int(os.getenv(env_var, default)), time.time()
        q = _hits[(name, user["uid"])]
        while q and now - q[0] > 3600:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(status_code=429, detail=f"Hourly limit of {limit} reached for this action. Try again later.")
        q.append(now)
    return check