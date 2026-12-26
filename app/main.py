import os
from datetime import datetime, timedelta, timezone
from typing import Literal

import jwt
import psycopg
from psycopg.rows import dict_row
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from pwdlib import PasswordHash

DB_URL = os.getenv("DATABASE_URL", "postgresql://app:localpass@127.0.0.1:5433/helpdesk")
SECRET_KEY = os.environ["SECRET_KEY"]
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")

app = FastAPI(title="Smart Helpdesk")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_methods=["*"],
    allow_headers=["*"],
)
password_hash = PasswordHash.recommended()
bearer = HTTPBearer()

class Ticket(BaseModel):
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)

class StatusUpdate(BaseModel):
    status: Literal["open", "in_progress", "resolved"]

class UserCreate(BaseModel):
    name: str = ""
    email: str
    password: str = Field(min_length=8)

def run(sql, params=()):
    with psycopg.connect(DB_URL, row_factory=dict_row) as conn:
        return conn.execute(sql, params).fetchall()

def one_or_404(rows):
    if not rows:
        raise HTTPException(status_code=404, detail="Ticket nahi mila")
    return rows[0]

TICKETS = """SELECT t.*, COALESCE(NULLIF(u.name, ''), u.email) AS student
FROM tickets t LEFT JOIN users u ON u.id = t.user_id"""

def current_user(cred: HTTPAuthorizationCredentials = Depends(bearer)) -> int:
    try:
        data = jwt.decode(cred.credentials, SECRET_KEY, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token galat ya expire ho gaya")
    return int(data["sub"])

def is_staff(user_id):
    rows = run("SELECT role FROM users WHERE id = %s", (user_id,))
    return bool(rows) and rows[0]["role"] in ("agent", "admin")

@app.get("/")
def home():
    return {"message": "Smart Helpdesk chal raha hai"}

@app.post("/register", status_code=201)
def register(user: UserCreate):
    sql = "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s) RETURNING id, email"
    try:
        return run(sql, (user.name, user.email, password_hash.hash(user.password)))[0]
    except psycopg.errors.UniqueViolation:
        raise HTTPException(status_code=409, detail="Email pehle se registered hai")

@app.post("/login")
def login(user: UserCreate):
    rows = run("SELECT * FROM users WHERE email = %s", (user.email,))
    if not rows or not password_hash.verify(user.password, rows[0]["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ya password galat hai")
    expiry = datetime.now(timezone.utc) + timedelta(minutes=30)
    token = jwt.encode({"sub": str(rows[0]["id"]), "exp": expiry}, SECRET_KEY, algorithm="HS256")
    return {"access_token": token, "token_type": "bearer"}

@app.get("/me")
def me(user_id: int = Depends(current_user)):
    return run("SELECT id AS user_id, email, name, role FROM users WHERE id = %s", (user_id,))[0]

@app.post("/tickets", status_code=201)
def create_ticket(ticket: Ticket, user_id: int = Depends(current_user)):
    sql = "INSERT INTO tickets (title, description, user_id) VALUES (%s, %s, %s) RETURNING *"
    return run(sql, (ticket.title, ticket.description, user_id))[0]

@app.get("/tickets")
def list_tickets(user_id: int = Depends(current_user)):
    if is_staff(user_id):
        return run(TICKETS + " ORDER BY t.id")
    return run(TICKETS + " WHERE t.user_id = %s ORDER BY t.id", (user_id,))

@app.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: int, user_id: int = Depends(current_user)):
    sql = TICKETS + " WHERE t.id = %s AND (t.user_id = %s OR %s)"
    return one_or_404(run(sql, (ticket_id, user_id, is_staff(user_id))))

@app.patch("/tickets/{ticket_id}")
def update_status(ticket_id: int, update: StatusUpdate, user_id: int = Depends(current_user)):
    if not is_staff(user_id):
        raise HTTPException(status_code=403, detail="Sirf agent status badal sakta hai")
    sql = "UPDATE tickets SET status = %s WHERE id = %s RETURNING *"
    return one_or_404(run(sql, (update.status, ticket_id)))

@app.delete("/tickets/{ticket_id}")
def delete_ticket(ticket_id: int, user_id: int = Depends(current_user)):
    sql = "DELETE FROM tickets WHERE id = %s AND user_id = %s RETURNING *"
    return one_or_404(run(sql, (ticket_id, user_id)))