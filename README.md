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
To send emails from the app, enable 2-Step Verification on the Gmail account and create an App Password. Set `SMTP_USERNAME` and `SMTP_APP_PASSWORD` in `backend/.env`; optional settings are `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM`. These settings belong in the backend deployment environment, never in frontend variables. Sending remains unavailable until configured.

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

## Single-project Vercel deployment
The root `vercel.json` uses Vercel Services (currently Beta) to deploy the frontend and FastAPI backend together as one Vercel project and one deployment URL. Import this repository once and keep the Vercel **Root Directory** set to the repository root (do not select `frontend` or `backend`).

1. Create one Vercel project from this GitHub repository. Set the project root to the repository root so Vercel reads `vercel.json`.
2. Use a managed PostgreSQL database such as Supabase. Set `DATABASE_URL` in the Vercel project environment to the provider's SQLAlchemy psycopg URL (`postgresql+psycopg://...`). Do not use the default SQLite file in serverless hosting because its filesystem is ephemeral.
3. Configure `FIREBASE_PROJECT_ID`, `ALLOWED_EMAILS` (comma-separated verified team emails), `CORS_ORIGINS` (the deployed site origin), and any needed `OPENAI_API_KEY` / `SERPER_API_KEY`. Add `SMTP_USERNAME` and `SMTP_APP_PASSWORD` to enable Gmail sending. Keep all secrets in Vercel environment settings, not Git.
4. Add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` to the project. Set `VITE_API_URL` to `/api` (do not use `http://localhost:8000` in Vercel). Local development keeps using `http://localhost:8000`.
5. Deploy once, add the deployed hostname to Firebase Authentication's authorized domains, then verify `/api/health` returns `{"status":"ok"}` and sign in with an allowlisted account.

The frontend includes an SPA rewrite so direct navigation to routes such as `/leads` works. On Vercel's free tier, serverless functions may cold-start; choose database connection limits/pooling appropriate for the hosting plan.

## Docker (optional): `docker compose up --build`
Needs `backend/.env` filled in and the `VITE_FIREBASE_*` values set in a root `.env` file.
