
"use client";

import { useState, useEffect, useRef } from "react";
import "./globals.css";


const API_URL = "http://127.0.0.1:8000";

export default function Home() {
  const [message_r, setMessage_r] = useState("");
  const [message_s, setMessage_s] = useState([]);
  const [username, setUsername] = useState("");
  const [currentUser, setCurrentUser] = useState("");
  const [error, setError] = useState("");
  const [initialMessagesLoaded, setInitialMessagesLoaded] = useState(false);

  const messageListRef = useRef(null);
  const isNearBottom = useRef(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("currentUser");

    if (savedUser) {
      setCurrentUser(savedUser);
    }
  }, []);

  // メッセージ取得
  useEffect(() => {
    async function loadMessages() {
      try {
        const response = await fetch(`${API_URL}/messages`);

        if (!response.ok) {
          throw new Error("メッセージの取得に失敗しました");
        }

        const data = await response.json();


        setMessage_s((previous) => {
          if (JSON.stringify(previous) === JSON.stringify(data)) {
            return previous;
          }

          return data;
        });

        setInitialMessagesLoaded(true);

      } catch (error) {
        console.error("取得エラー:", error);
      }
    }

    loadMessages();

    const intervalId = setInterval(loadMessages, 3000);

    return () => clearInterval(intervalId);
  }, []);

  // 最新メッセージへの自動スクロール
  useEffect(() => {
    if (!currentUser || !initialMessagesLoaded) return;
    if (!isNearBottom.current) return;

    requestAnimationFrame(() => {
      if (messageListRef.current) {
        messageListRef.current.scrollTop =
          messageListRef.current.scrollHeight;
      }
    });
  }, [currentUser, initialMessagesLoaded, message_s]);

  // スクロール位置の判定
  function handleScroll() {
    const element = messageListRef.current;

    if (!element) return;

    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    isNearBottom.current = distanceFromBottom < 100;
  }

  // 入室処理

  function enterRoom() {
    const trimmedUsername = username.trim();

    if (trimmedUsername === "") {
      setError("ユーザー名を入力してください");
      return;
    }

    if (trimmedUsername.length > 30) {
      setError("ユーザー名は30文字以内にしてください");
      return;
    }

    setError("");

    // ユーザー名をブラウザに保存
    localStorage.setItem("currentUser", trimmedUsername);

    isNearBottom.current = true;

    setCurrentUser(trimmedUsername);
  }

  // ログアウト処理
  function logout() {
    localStorage.removeItem("currentUser");

    setCurrentUser("");
    setUsername("");
    setMessage_r("");
    setError("");
  }


  // メッセージ送信
  async function sendMessage() {
    if (message_r.trim() === "") {
      setError("メッセージを入力してください");
      return;
    }

    if (message_r.length > 500) {
      setError("メッセージは500文字以内にしてください");
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: currentUser,
          text: message_r
        })
      });

      if (!response.ok) {
        throw new Error("メッセージの送信に失敗しました");
      }

      const newMessage = await response.json();

      isNearBottom.current = true;

      setMessage_s((previous) => [
        ...previous,
        newMessage
      ]);

      setMessage_r("");

    } catch (error) {
      setError(error.message);
    }
  }

  // ログイン画面
  if (currentUser === "") {
    const usernameOverLimit = username.length > 30;
    const usernameInvalid =
      username.trim() === "" || usernameOverLimit;

    return (
      <main className="page">
        <section className="loginCard">
          <h1>チャットルーム</h1>
          <p>ユーザー名を入力して入室してください。</p>

          <input
            className="loginInput"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError("");
            }}
            placeholder="ユーザー名"
          />

          <div className={`counter ${usernameOverLimit ? "overLimit" : ""}`}>
            {username.length} / 30
          </div>

          {usernameOverLimit && (
            <p className="errorMessage">
              ユーザー名は30文字以内にしてください。
            </p>
          )}

          {error && (
            <p className="errorMessage">{error}</p>
          )}

          <button
            className="primaryButton"
            disabled={usernameInvalid}
            onClick={enterRoom}
          >
            入室
          </button>
        </section>
      </main>
    );
  }

  // チャット画面
  return (
    <main className="chatPage">

      <header className="chatHeader">
        <h1>チャットルーム</h1>

        <div className="headerUser">
          <span>ログイン中：{currentUser}</span>

          <button
            className="logoutButton"
            onClick={logout}
          >
            ログアウト
          </button>
        </div>
      </header>

      <section
        className="messageList"
        ref={messageListRef}
        onScroll={handleScroll}
      >
        <MessageList
          messages={message_s}
          currentUser={currentUser}
        />
      </section>

      <MessageInput
        message={message_r}
        setMessage={setMessage_r}
        onSend={sendMessage}
        error={error}
      />

    </main>
  );
}


// メッセージ一覧

function MessageList({ messages, currentUser }) {
  return (
    <div className="messageContainer">
      {messages.map((message, index) => {
        const previousMessage = messages[index - 1];

        const isSameUser =
          previousMessage &&
          previousMessage.username === message.username;

        const isMine = message.username === currentUser;

        return (
          <div
            key={message.id}
            className={`messageRow ${
              isMine ? "myMessage" : ""
            } ${isSameUser ? "sameUser" : "newUser"}`}
          >
            <div className="messageContent">

              {!isSameUser && (
                <small className="messageUsername">
                  {message.username}
                </small>
              )}

              <p className="messageBubble">
                {message.text}
              </p>

            </div>
          </div>
        );
      })}
    </div>
  );
}



// メッセージ入力欄
function MessageInput({ message, setMessage, onSend, error }) {

  const isOverLimit = message.length > 500;
  const isEmpty = message.trim() === "";
  const isInvalid = isOverLimit || isEmpty;

  return (
    <footer className="composer">

      <div className="composerInner">

        <textarea
          className="messageTextarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="メッセージを入力..."
          rows={3}
          onKeyDown={(e) => {

            // 日本語変換中は送信しない
            if (
              e.nativeEvent.isComposing ||
              e.nativeEvent.keyCode === 229
            ) {
              return;
            }

            // Enterで送信、Shift + Enterで改行
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();

              if (!isInvalid) {
                onSend();
              }
            }
          }}
        />

        <div className="composerBottom">

          <div className="composerFeedback">
            {error && (
              <p className="errorMessage">{error}</p>
            )}

            {isOverLimit && (
              <p className="errorMessage">
                文字数制限を超えています。
              </p>
            )}

          </div>

          <div className="composerActions">

            <span className={`counter ${
              isOverLimit ? "overLimit" : ""
            }`}>
              {message.length} / 500
            </span>

            <button
              className="primaryButton sendButton"
              disabled={isInvalid}
              onClick={onSend}
            >
              送信
            </button>

          </div>

        </div>

      </div>

    </footer>
  );
}
