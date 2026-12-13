import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect

from app.database import engine
from app.models import orm  # noqa: F401  (registers tables)
from app.routes import ai, discover, emails, leads, settings

BASE = Path(__file__).resolve().parent.parent
log = logging.getLogger("leadhunter")


def run_migrations() -> None:
    cfg = Config()
    cfg.set_main_option("script_location", str(BASE / "alembic"))
    tables = inspect(engine)
    if tables.has_table("leads") and not tables.has_table("alembic_version"):
        command.stamp(cfg, "0001")  # database created by an earlier version
    command.upgrade(cfg, "head")


@asynccontextmanager
async def lifespan(_: FastAPI):
    run_migrations()
    if os.getenv("AUTH_DISABLED", "").lower() in ("1", "true"):
        log.warning("AUTH_DISABLED is on: anyone can use this API. Never deploy like this.")
    elif not (os.getenv("ALLOWED_EMAILS") or os.getenv("ALLOWED_EMAIL_DOMAINS")):
        log.warning("No ALLOWED_EMAILS / ALLOWED_EMAIL_DOMAINS set: any registered Firebase user can access all leads.")
    yield


app = FastAPI(title="LeadHunter AI API", version="1.0.0", lifespan=lifespan)

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"],
                   expose_headers=["X-Total-Count"])

for module in (leads, ai, emails, discover, settings):
    app.include_router(module.router)


@app.get("/health", tags=["meta"])
def health() -> dict[str, str]:
    return {"status": "ok"}
