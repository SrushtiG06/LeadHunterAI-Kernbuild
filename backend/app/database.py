import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# No Docker needed: with no DATABASE_URL set, a local SQLite file is used.
# For PostgreSQL set e.g. postgresql+psycopg://leadhunter:leadhunter@localhost:5432/leadhunter
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./leadhunter.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
