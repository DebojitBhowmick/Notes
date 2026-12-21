import { useState } from "react";
import { toDateKey } from "./Calender.jsx";

const dayFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const yearFmt = new Intl.DateTimeFormat(undefined, { year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

const CHECKBOX_RE = /^- \[([ xX])\] (.*)$/;

function renderContent(content, onToggleLine) {
  const lines = content.split("\n");
  const hasChecklist = lines.some((line) => CHECKBOX_RE.test(line));
  if (!hasChecklist) return <p>{content}</p>;

  return (
    <div className="entry-body">
      {lines.map((line, idx) => {
        const match = CHECKBOX_RE.exec(line);
        if (!match) {
          return (
            <p key={idx} className="entry-line">
              {line || "\u00A0"}
            </p>
          );
        }
        const checked = match[1].toLowerCase() === "x";
        return (
          <label key={idx} className={`checklist-item${checked ? " checked" : ""}`}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => onToggleLine(idx, !checked)}
            />
            <span>{match[2]}</span>
          </label>
        );
      })}
    </div>
  );
}

export default function NoteEntry({ note, onDelete, onUpdate }) {
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [noteDate, setNoteDate] = useState(() => note.note_date || toDateKey(note.created_at));
  const [tag, setTag] = useState(note.tag || "");

  const displayDate = note.note_date
    ? (() => {
        const [y, m, d] = note.note_date.split("-").map(Number);
        return new Date(y, m - 1, d);
      })()
    : new Date(note.created_at);
  const createdTime = new Date(note.created_at);

  function startEdit() {
    setTitle(note.title);
    setContent(note.content);
    setNoteDate(note.note_date || toDateKey(note.created_at));
    setTag(note.tag || "");
    setError("");
    setConfirming(false);
    setEditing(true);
  }

  async function saveEdit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onUpdate(note.id, {
        title: title.trim(),
        content: content.trim(),
        note_date: noteDate || null,
        tag: tag.trim(),
      });
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function togglePin() {
    setBusy(true);
    try {
      await onUpdate(note.id, { pinned: !note.pinned });
    } finally {
      setBusy(false);
    }
  }

  async function toggleChecklistLine(lineIdx, nextChecked) {
    const lines = note.content.split("\n");
    lines[lineIdx] = lines[lineIdx].replace(/^- \[[ xX]\] /, nextChecked ? "- [x] " : "- [ ] ");
    await onUpdate(note.id, { content: lines.join("\n") });
  }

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
    <article className={`entry${note.pinned ? " pinned" : ""}`} id={`note-${note.id}`}>
      <time className="entry-date" dateTime={note.note_date || note.created_at}>
        <strong>{dayFmt.format(displayDate)}</strong>
        <span>{yearFmt.format(displayDate)}</span>
        <span>{timeFmt.format(createdTime)}</span>
      </time>

      <div className="entry-main">
        {editing ? (
          <form className="entry-edit" onSubmit={saveEdit}>
            <input
              className="entry-edit-title"
              aria-label="Edit note title"
              value={title}
              maxLength={100}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              className="entry-edit-body"
              aria-label="Edit note content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
            <div className="composer-meta">
              <input
                type="date"
                className="composer-date"
                aria-label="Edit note date"
                value={noteDate}
                onChange={(e) => setNoteDate(e.target.value)}
                required
              />
              <input
                list="tag-presets"
                className="composer-tag"
                placeholder="Tag (optional)"
                aria-label="Edit note tag"
                maxLength={30}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="entry-actions">
              <button type="submit" className="btn primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setEditing(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="entry-header">
              <h2>{note.title}</h2>
              <div className="entry-badges">
                {note.pinned && <span className="badge pinned">Pinned</span>}
                {note.tag && <span className="badge">{note.tag}</span>}
              </div>
            </div>
            {renderContent(note.content, toggleChecklistLine)}
            <div className="entry-actions">
              <button type="button" className="btn ghost" onClick={togglePin} disabled={busy}>
                {note.pinned ? "Unpin" : "Pin"}
              </button>
              <button type="button" className="btn ghost" onClick={startEdit} disabled={busy}>
                Edit
              </button>
              {confirming ? (
                <>
                  <button type="button" className="btn danger" onClick={remove} disabled={busy}>
                    {busy ? "Deleting…" : "Delete note"}
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setConfirming(false)}
                    disabled={busy}
                  >
                    Keep it
                  </button>
                </>
              ) : (
                <button type="button" className="btn ghost" onClick={() => setConfirming(true)}>
                  Delete
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
