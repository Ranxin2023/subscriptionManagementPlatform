
import { useState } from "react";
import "./Chatbot.css";

interface SubscriptionData {
  name: string;
  startDate: string;
  endDate: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatbotProps {
  onAddSubscription: (data: SubscriptionData) => void;
}

function Chatbot({ onAddSubscription }: ChatbotProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [history, setHistory] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  const validDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const date = new Date(value + "T00:00:00Z");

    return (
      !isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: "user",
      content: input.trim(),
    };

    const newHistory = [...history, userMessage];

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    const date = new Date();
    const today = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: newHistory,
          today,
        }),
      });

      if (!response.ok) {
        throw new Error("Request failed");
      }

      const data = await response.json();

      let reply = data.message;

      if (data.action === "add") {
        if (
          typeof data.name !== "string" ||
          !data.name.trim() ||
          !validDate(data.startDate) ||
          !validDate(data.endDate) ||
          data.endDate < data.startDate
        ) {
          throw new Error("Invalid subscription data");
        }

        onAddSubscription({
          name: data.name.trim(),
          startDate: data.startDate,
          endDate: data.endDate,
        });

        reply = `Successfully added ${data.name}
Start Date: ${data.startDate}
End Date: ${data.endDate}`;

        setHistory([]);
      } else {
        setHistory([
          ...newHistory,
          { role: "assistant", content: reply },
        ]);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply,
        },
      ]);

    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Failed to process your request.",
        },
      ]);

      setInput(userMessage.content);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chatbot">
      <h2>AI Subscription Assistant</h2>

      <div className="chat-messages">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`chat-message ${message.role}`}
          >
            {message.content}
          </div>
        ))}

        {loading && (
          <div className="chat-message assistant">
            Thinking...
          </div>
        )}
      </div>

      <div className="chat-input">
        <input
          type="text"
          placeholder="Enter your subscription details..."
          value={input}
          disabled={loading}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />

        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default Chatbot;
