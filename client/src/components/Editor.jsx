import { useState } from "react";
import { Sparkles } from "lucide-react";
import Button from "./Button";

export default function Editor({ onSave, saving }) {
  const [text, setText] = useState("");

  const submit = () => text.trim() && !saving && onSave(text);

  return (
    <div className="card editor">
      <h2>New entry</h2>
      <textarea
        autoFocus
        placeholder="How was your day?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === "Enter" && submit()}
      />
      <div className="editor-foot">
        <span className="muted">{text.length} characters · Ctrl+Enter to save</span>
        <Button icon={Sparkles} onClick={submit} disabled={saving || !text.trim()}>
          {saving ? "Analyzing..." : "Save & analyze"}
        </Button>
      </div>
    </div>
  );
}
