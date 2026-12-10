
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from database import init_db, get_connection
from fastapi.middleware.cors import CORSMiddleware
import sqlite3

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def home():
    return {"message": "Hello FastAPI!"}


class Message(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    username: str = Field(min_length=1, max_length=30)
    text: str = Field(min_length=1, max_length=500)


@app.post("/messages")
def create_message(message: Message):
    conn = get_connection()

    try:
        cursor = conn.execute(
            "INSERT INTO messages (username, text) VALUES (?, ?)",
            (message.username, message.text)
        )

        conn.commit()

        return {
            "id": cursor.lastrowid,
            "username": message.username,
            "text": message.text
        }

    except sqlite3.Error:
        conn.rollback()
        raise HTTPException(
            status_code=500,
            detail="メッセージの保存に失敗しました"
        )

    finally:
        conn.close()



@app.get("/messages")
def get_messages():
    conn = get_connection()

    try:
        messages = conn.execute(
            """
            SELECT *
            FROM (
                SELECT *
                FROM messages
                ORDER BY id DESC
                LIMIT 100
            )
            ORDER BY id ASC
            """
        ).fetchall()

        return [dict(message) for message in messages]

    except sqlite3.Error:
        raise HTTPException(
            status_code=500,
            detail="メッセージの取得に失敗しました"
        )

    finally:
        conn.close()



init_db()
