from fastapi import FastAPI
from pydantic import BaseModel
from database import init_db, get_connection
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Hello FastAPI!"}

class Message(BaseModel):
    username: str
    text: str


@app.post("/messages")
def create_message(message: Message):
    conn = get_connection()

    cursor = conn.execute(
        "INSERT INTO messages (username, text) VALUES (?, ?)",
        (message.username, message.text)
    )

    conn.commit()

    message_id = cursor.lastrowid

    conn.close()

    return {
        "id": message_id,
        "username": message.username,
        "text": message.text
    }

@app.get("/messages")
def get_messages():
    conn = get_connection()

    messages = conn.execute(
        "SELECT * FROM messages ORDER BY id"
    ).fetchall()

    conn.close()

    return [dict(message) for message in messages]


init_db()