import { useEffect, useState } from "react";
import { toDateKey } from "./Calender.jsx";

export default function Composer({ onSave, selectedDate }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [noteDate, setNoteDate] = useState(() => selectedDate || toDateKey(new Date()));
  const [tag, setTag] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (selectedDate) setNoteDate(selectedDate);
  }, [selectedDate]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave(title.trim(), content.trim(), { noteDate, tag: tag.trim() });
      setTitle("");
      setContent("");
      setTag("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="composer" onSubmit={submit}>
      <input
        className="composer-title"
        placeholder="Title"
        aria-label="Note title"
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        className="composer-body"
        placeholder="Start writing… (use - [ ] for checklist items)"
        aria-label="Note content"
        rows={4}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
      />
      <div className="composer-bar">
        <div className="composer-meta">
          <input
            type="date"
            className="composer-date"
            aria-label="Note date"
            value={noteDate}
            onChange={(e) => setNoteDate(e.target.value)}
            required
          />
          <input
            list="tag-presets"
            className="composer-tag"
            placeholder="Tag (optional)"
            aria-label="Note tag"
            maxLength={30}
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          />
          <datalist id="tag-presets">
            <option value="Work" />
            <option value="Personal" />
            <option value="Study" />
            <option value="Idea" />
          </datalist>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving…" : "Save note"}
        </button>
      </div>
    </form>
  );
}
