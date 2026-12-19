# LeadHunter AI — Backend

## Run with Docker (PostgreSQL + API)
```
copy backend\.env.example backend\.env
docker compose up --build
```

## Run locally
```
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --env-file .env
```
Docs: http://localhost:8000/docs. Alembic migrations create/update tables on startup; the database starts empty.
Local runs use SQLite by default. To use the Compose PostgreSQL service from the host, start it with `docker compose up db -d` and set `DATABASE_URL=postgresql+psycopg://leadhunter:leadhunter@localhost:5432/leadhunter` in `backend\.env`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/leads?q=&status=` | List / search / filter |
| POST | `/leads` | Create (score auto-calculated when left at 0) |
| GET | `/leads/{id}` | One lead |
| PATCH | `/leads/{id}/status` | Move through the pipeline |
| POST | `/ai/research` | Scrape + summarise a website (nothing saved) |
| POST | `/ai/enrich/{id}` | Re-research a lead and fill its fields |
| POST | `/ai/email/{id}` | Generate an outreach email |
| GET | `/leads/{id}/score` | Score breakdown for one lead |
| GET / PUT | `/settings/scoring` | Read / change scoring weights (must total 100) |
| POST | `/settings/scoring/rescore` | Re-score every lead with the current weights |

With `OPENAI_API_KEY` set, research and emails use OpenAI. Without it, simple rule-based fallbacks are used. Lead discovery saves provider search results directly instead of waiting for website crawls.
Website research reads the homepage and up to two relevant same-site About, Team, Contact, or Services pages. It uses structured business data when available and leaves unsupported details blank rather than guessing. Only public websites can be researched (private and local addresses are rejected).
