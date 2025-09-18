// src/App.jsx
import React, { useState, useEffect, useRef } from "react";
import "./App.scss";

const BACKEND_URL = "http://127.0.0.1:8002/chat"; // your LLM backend

function App() {
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

const [sessionId, setSessionId] = useState(() => {
    const existing = localStorage.getItem("sessionId");
    if (existing) return existing;

    const newId = Date.now().toString();
    localStorage.setItem("sessionId", newId);
    return newId;
  });
  
  const messagesEndRef = useRef(null);

  // Scroll to bottom when new messages are added
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  
   useEffect(() => {
    localStorage.setItem("sessionId", sessionId);
  }, [sessionId]);

     useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8002/history/${sessionId}`);
        const data = await res.json();
        if (data.history && data.history.length > 0) {
          // Map "User: Hello" => { author: "user", content: "Hello" }
          const formatted = data.history.map((msg) => {
            const parts = msg.split(": ");
            return { author: parts[0].toLowerCase(), content: parts.slice(1).join(": ") };
          });
          setMessages(formatted);
        }
      } catch (err) {
        console.error("Failed to fetch history:", err);
      }
    };

    fetchHistory();
  }, [sessionId]);

  const sendMessage = async () => {
    if (!query.trim()) return;

    const userMessage = { role: "user", content: query };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const res = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, session_id: sessionId  }),
      });

      const data = await res.json();
      const botMessage = { role: "bot", content: data.answer || "No answer" };
       if (data.error) {
        setError(data.error); // show error from backend
       
      } else {
        setMessages((prev) => [...prev, botMessage]);
      }

      
    } catch (err) {
      console.error(err);
      const botMessage = { role: "bot", content: "Error: Could not reach server" };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setQuery("");
      setLoading(false);
    }
  };

  const resetChat = async() => {

     try {
      await fetch(`http://127.0.0.1:8002/reset/${sessionId}`, {
        method: "POST",
      });
      setMessages([]); 
      localStorage.removeItem("sessionId"); 
      setError("");
    } catch (err) {
      alert("❌ Failed to reset session: " + err.message);
    }
    
    
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") sendMessage();
  };

  return (
    <div className="chat-container">
      <h1>Voosh AI Chatbot</h1>

      <div className="chat-box">
        { messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            {msg.content}
          </div>
        ))}
         { error && <p style={{ color: "red" }}><b>Error:</b> {error}</p>}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <input
          type="text"
          value={query}
          placeholder="Type your message..."
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={loading}
        />
        <button onClick={sendMessage} disabled={loading}>
          {loading ? "Sending..." : "Send"}
        </button>
        <button onClick={resetChat}>Reset</button>
      </div>
    </div>
  );
}

export default App;
