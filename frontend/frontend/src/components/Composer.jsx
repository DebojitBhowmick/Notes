import { useState } from "react";

export default function Composer({ onSave }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave(title.trim(), content.trim());
      setTitle("");
      setContent("");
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
        placeholder="Start writing…"
        aria-label="Note content"
        rows={4}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
      />
      <div className="composer-bar">
        {error ? <p className="error" role="alert">{error}</p> : <span />}
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving…" : "Save note"}
        </button>
      </div>
    </form>
  );
}
