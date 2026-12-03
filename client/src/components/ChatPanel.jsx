import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { askJournal } from "../api";
import Button from "./Button";

const SUGGESTIONS = [
  "How have I been feeling lately?",
  "What made me happy?",
  "What has been stressing me out?",
];

export default function ChatPanel() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = async (question) => {
    const q = (question ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const r = await askJournal(q);
      setMessages((m) => [...m, { role: "ai", text: r.answer, sources: r.sources }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "ai", text: e.message, error: true }]);
    }
    setBusy(false);
  };

  return (
    <div className="card chat">
      <h2>Ask your journal</h2>

      <div className="messages">
        {messages.length === 0 && (
          <div className="suggestions">
            <p className="muted">Try asking:</p>
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role} ${m.error ? "error" : ""}`}>
            <p>{m.text}</p>
            {m.sources?.length > 0 && (
              <div className="sources">
                <span className="muted">Based on:</span>
                {m.sources.map((s) => (
                  <span key={s.id} className="source" title={s.text}>
                    {s.score.toFixed(2)} · {s.text.slice(0, 40)}
                    {s.text.length > 40 ? "…" : ""}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {busy && <div className="bubble ai muted">Thinking…</div>}
        <div ref={endRef} />
      </div>

      <div className="chat-input">
        <input
          placeholder="Ask about your entries"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <Button icon={Send} onClick={() => send()} disabled={busy || !input.trim()}>
          Ask
        </Button>
      </div>
    </div>
  );
}
