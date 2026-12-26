# Smart Helpdesk

A campus helpdesk web app where students raise tickets and staff update their status.

## Features
- Register and login with JWT authentication
- Argon2 password hashing
- Role-based access (user, agent, admin)
- Students can create, view and delete their own tickets
- Agents can view all tickets and change status
- Search and filter by status

## Tech Stack
- **Backend:** FastAPI, PostgreSQL 17, psycopg
- **Frontend:** React, Vite, plain CSS
- **Tools:** Docker

## Run Locally (Windows PowerShell)

Backend:
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
docker compose up -d db
Get-Content schema.sql | docker compose exec -T db psql -U app -d helpdesk
$env:SECRET_KEY = python -c "import secrets; print(secrets.token_hex(32))"
python -m uvicorn app.main:app --port 8003
```

Frontend (in a new terminal):
```powershell
cd ui-new/frontend
npm install
npm run dev
```

Open http://localhost:5173. API docs are at http://127.0.0.1:8003/docs.
