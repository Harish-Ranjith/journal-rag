import { useState } from "react";
import { Plus, Search } from "lucide-react";
import Button from "./Button";

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function EntryList({ entries, selectedId, onSelect, onNew }) {
  const [query, setQuery] = useState("");
  const shown = entries.filter((e) => e.text.toLowerCase().includes(query.toLowerCase()));

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <h1>My Journal</h1>
        <Button icon={Plus} onClick={onNew}>New</Button>
      </div>

      <label className="search">
        <Search size={16} />
        <input
          placeholder="Search entries"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      <div className="entry-list">
        {shown.length === 0 && <p className="muted pad">No entries yet.</p>}
        {shown.map((e) => (
          <button
            key={e._id}
            className={`entry-item ${e._id === selectedId ? "active" : ""}`}
            onClick={() => onSelect(e._id)}
          >
            <span className="entry-date">
              <i className={`dot dot-${e.analysis?.sentiment || "default"}`} />
              {formatDate(e.createdAt)}
            </span>
            <span className="entry-preview">{e.text}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
