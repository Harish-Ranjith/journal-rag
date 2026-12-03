import { Trash2 } from "lucide-react";
import Badge, { toneFor } from "./Badge";
import Button from "./Button";

export default function EntryView({ entry, onDelete }) {
  const a = entry.analysis || {};
  return (
    <article className="card">
      <div className="entry-head">
        <span className="muted">
          {new Date(entry.createdAt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}
        </span>
        <Button variant="danger" icon={Trash2} onClick={() => onDelete(entry._id)}>
          Delete
        </Button>
      </div>

      <p className="entry-text">{entry.text}</p>

      <div className="badges">
        {a.sentiment && <Badge tone={toneFor(a.sentiment)}>{a.sentiment}</Badge>}
        {a.tone && <Badge>{a.tone}</Badge>}
        {a.emotions?.map((emo) => (
          <Badge key={emo}>{emo}</Badge>
        ))}
      </div>
    </article>
  );
}
