import { useEffect, useState } from "react";
import { BookOpen, MessageCircle } from "lucide-react";
import { getEntries, createEntry, deleteEntry } from "./api";
import EntryList from "./components/EntryList";
import EntryView from "./components/EntryView";
import Editor from "./components/Editor";
import ChatPanel from "./components/ChatPanel";
import Button from "./components/Button";

export default function App() {
  const [entries, setEntries] = useState([]);
  const [selectedId, setSelectedId] = useState(null); // null = writing a new entry
  const [view, setView] = useState("journal"); // "journal" | "chat"
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setEntries(await getEntries());
    } catch {
      setError("Could not reach the server. Is it running on port 5000?");
    }
  };
  useEffect(() => {
    load();
  }, []);

  const handleSave = async (text) => {
    setSaving(true);
    setError("");
    try {
      const entry = await createEntry(text);
      await load();
      setSelectedId(entry._id);
    } catch (e) {
      setError(e.message);
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    await deleteEntry(id);
    setSelectedId(null);
    load();
  };

  const selected = entries.find((e) => e._id === selectedId);

  const openEntry = (id) => {
    setSelectedId(id);
    setView("journal");
  };

  return (
    <div className="app">
      <EntryList
        entries={entries}
        selectedId={view === "journal" ? selectedId : null}
        onSelect={openEntry}
        onNew={() => openEntry(null)}
      />

      <main className="main">
        <nav className="tabs">
          <Button
            variant={view === "journal" ? "primary" : "ghost"}
            icon={BookOpen}
            onClick={() => setView("journal")}
          >
            Journal
          </Button>
          <Button
            variant={view === "chat" ? "primary" : "ghost"}
            icon={MessageCircle}
            onClick={() => setView("chat")}
          >
            Ask
          </Button>
        </nav>

        {error && <div className="error-banner">{error}</div>}

        {view === "chat" ? (
          <ChatPanel />
        ) : selected ? (
          <EntryView entry={selected} onDelete={handleDelete} />
        ) : (
          <Editor key="new" onSave={handleSave} saving={saving} />
        )}
      </main>
    </div>
  );
}
