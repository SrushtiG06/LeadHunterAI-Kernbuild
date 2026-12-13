"""Simple in-memory sliding-window limiter (per process). Use Redis if you run several workers."""
import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request

from app.models.orm import UserORM
from app.services.auth import get_current_user

_hits: dict[str, deque] = defaultdict(deque)


def hit(key: str, max_calls: int, per_seconds: int) -> None:
    now, window = time.monotonic(), _hits[key]
    while window and now - window[0] > per_seconds:
        window.popleft()
    if len(window) >= max_calls:
        raise HTTPException(status_code=429, detail="Too many requests, please wait a moment")
    window.append(now)


def limit(name: str, max_calls: int, per_seconds: int = 60):
    def dependency(user: UserORM = Depends(get_current_user)) -> None:
        hit(f"{name}:{user.id}", max_calls, per_seconds)
    return dependency


def limit_ip(name: str, max_calls: int, per_seconds: int = 60):
    def dependency(request: Request) -> None:
        hit(f"{name}:{request.client.host if request.client else '?'}", max_calls, per_seconds)
    return dependency
