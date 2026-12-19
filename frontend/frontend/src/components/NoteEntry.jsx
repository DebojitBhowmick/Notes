import { useState } from "react";

const dayFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const yearFmt = new Intl.DateTimeFormat(undefined, { year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export default function NoteEntry({ note, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const displayDate = note.note_date
    ? (() => {
        const [y, m, d] = note.note_date.split("-").map(Number);
        return new Date(y, m - 1, d);
      })()
    : new Date(note.created_at);
  const createdTime = new Date(note.created_at);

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
    <article className="entry" id={`note-${note.id}`}>
      <time className="entry-date" dateTime={note.note_date || note.created_at}>
        <strong>{dayFmt.format(displayDate)}</strong>
        <span>{yearFmt.format(displayDate)}</span>
        <span>{timeFmt.format(createdTime)}</span>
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
