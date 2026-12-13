# LeadHunter AI

AI-powered lead generation and CRM for KernBuild. React + TypeScript + Tailwind frontend, FastAPI backend,
SQLite (or PostgreSQL), OpenAI for research and emails, Serper.dev for finding companies, Firebase for login.

## API keys and settings you need
| What | Where to get it | Goes in |
|---|---|---|
| OpenAI key | platform.openai.com → API keys | `backend/.env` → `OPENAI_API_KEY` |
| Serper key (company discovery) | serper.dev → API key (free credits) | `backend/.env` → `SERPER_API_KEY` |
| Firebase project id | Firebase console → Project settings | `backend/.env` → `FIREBASE_PROJECT_ID` |
| Firebase web config (4 values) | Firebase console → Project settings → Your apps → Web app | `frontend/.env` → `VITE_FIREBASE_*` |

Firebase setup: create a project → Build → Authentication → Get started → enable **Email/Password** and **Google**.
Before sharing the app, set `ALLOWED_EMAIL_DOMAINS` or `ALLOWED_EMAILS` in `backend/.env`, otherwise any person who registers can see your leads.
Without an OpenAI key, research and emails use simple built-in rules. Without a Serper key, "Find leads" shows a setup message.

## Run locally (two terminals)
```
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # then fill it in
uvicorn app.main:app --reload --env-file .env
```
```
cd frontend
npm install
copy .env.example .env            # macOS/Linux: cp .env.example .env   (then fill it in)
npm run dev
```
App: http://localhost:5173 · API docs: http://localhost:8000/docs

## Tests
```
cd backend
pip install -r requirements-dev.txt
python -m pytest
```

## Database changes
Local development uses SQLite at `backend/leadhunter.db`; Docker Compose uses PostgreSQL with a persistent `pgdata` volume. New databases start empty. Alembic migrations run on API startup. After editing `backend/app/models/orm.py`:
`cd backend && alembic revision --autogenerate -m "describe change"`.

Back up the database before migrations or manual data cleanup. For production, use a managed PostgreSQL instance, replace the example database credentials, and configure automated backups and restore testing.

## Docker (optional): `docker compose up --build`
Needs `backend/.env` filled in and the `VITE_FIREBASE_*` values set in a root `.env` file.
