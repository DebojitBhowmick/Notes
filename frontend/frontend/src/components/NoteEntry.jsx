import { useState } from "react";

const dayFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const yearFmt = new Intl.DateTimeFormat(undefined, { year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export default function NoteEntry({ note, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const date = new Date(note.created_at);

  async function remove() {
    setBusy(true);
    try {
      await onDelete(note.id);
    } catch {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <article className="entry">
      <time className="entry-date" dateTime={note.created_at}>
        <strong>{dayFmt.format(date)}</strong>
        <span>{yearFmt.format(date)}</span>
        <span>{timeFmt.format(date)}</span>
      </time>
      <div className="entry-main">
        <h2>{note.title}</h2>
        <p>{note.content}</p>
        <div className="entry-actions">
          {confirming ? (
            <>
              <button className="btn danger" onClick={remove} disabled={busy}>
                {busy ? "Deleting…" : "Delete note"}
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)} disabled={busy}>
                Keep it
              </button>
            </>
          ) : (
            <button className="btn ghost" onClick={() => setConfirming(true)}>
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
