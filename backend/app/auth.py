"""Verifies Firebase ID tokens sent by the frontend (Authorization: Bearer <token>)."""
import os

import cachecontrol
import requests
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests as g_requests
from google.oauth2 import id_token

_bearer = HTTPBearer(auto_error=False)
_request = g_requests.Request(session=cachecontrol.CacheControl(requests.session()))


def _csv(name: str) -> set[str]:
    return {x.strip().lower() for x in os.getenv(name, "").split(",") if x.strip()}


def current_user(creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    if os.getenv("AUTH_DISABLED", "").lower() in ("1", "true"):
        return {"uid": "dev", "email": "dev@localhost"}
    project_id = os.getenv("FIREBASE_PROJECT_ID", "")
    if not project_id:
        raise HTTPException(status_code=503, detail="The server is missing FIREBASE_PROJECT_ID")
    if creds is None:
        raise HTTPException(status_code=401, detail="Please sign in")
    try:
        claims = id_token.verify_firebase_token(creds.credentials, _request, audience=project_id)
    except Exception:
        claims = None
    if not claims:
        raise HTTPException(status_code=401, detail="Your sign-in is invalid or has expired")

    emails, domains = _csv("ALLOWED_EMAILS"), _csv("ALLOWED_EMAIL_DOMAINS")
    if emails or domains:
        email = (claims.get("email") or "").lower()
        if not claims.get("email_verified"):
            raise HTTPException(status_code=403, detail="Please verify your email address, then sign in again")
        if email not in emails and email.rsplit("@", 1)[-1] not in domains:
            raise HTTPException(status_code=403, detail="Your account is not on this team's access list")
    return {"uid": claims["sub"], "email": claims.get("email", "")}