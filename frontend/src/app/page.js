"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [message_r, setMessage_r] = useState("");
  const [message_s, setMessage_s] = useState([]);
  const [username, setUsername] = useState("");
  const [currentUser, setCurrentUser] = useState("");



  useEffect(() => {

    async function loadMessages() {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/messages"
        );

        if (!response.ok) {
          throw new Error("メッセージの取得に失敗しました");
        }

        const data = await response.json();

        setMessage_s(data);

      } catch (error) {
        console.error("取得エラー:", error);
      }
    }

    loadMessages();

    const intervalId = setInterval(loadMessages, 3000);

    return () => clearInterval(intervalId);
  }, []);



  async function sendMessage(username) {
    if (message_r.trim() === "") {
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:8000/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: username,
          text: message_r
        })
      });

      if (!response.ok) {
        throw new Error("メッセージの送信に失敗しました");
      }

      const newMessage = await response.json();

      setMessage_s([
        ...message_s,
        newMessage
      ]);

      setMessage_r("");

    } catch (error) {
      alert(error.message);
    }
  }

  if (currentUser === "") {
    return (
      <main>
        <h1>ログイン</h1>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="ユーザー名"
        />


        <button
          onClick={() => {
            const trimmedUsername = username.trim();

            if (trimmedUsername !== "") {
              setCurrentUser(trimmedUsername);
            }
          }}
        >
          入室
        </button>


      </main>
    )
  }


  return (
    <main>
      <h1>メッセージを入力</h1>

      <MessageList 
        messages={message_s} 
        currentUser={currentUser}
      />

      <MessageInput 
        message={message_r}
        setMessage={setMessage_r}
        onSend={sendMessage}  
        currentUser={currentUser}    
      />


    </main>
  );
}


function MessageList({ messages, currentUser }) {
  return(
    <div>
      {messages.map((message, index) => (
        <div
          key={index}
          style={
            {
              display: "flex",
              justifyContent:
                message.username === currentUser ? "flex-end" : "flex-start"
            }
          }
        >
          <p
            style={{
              backgroundColor: message.username === currentUser ? "#dbeafe" : "#e5e7eb",
              padding: "10px 15px",
              borderRadius: "15px",
              maxWidth: "70%"
            }}
            >
              {message.text}
          </p>
        </div>
      ))}
    </div>
  );
}


function MessageInput({ message, setMessage, onSend, currentUser }) {
  return (
    <div>
      <input
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <button onClick={() => onSend(currentUser)}>
        送信
      </button>


    </div>
  
  );
}