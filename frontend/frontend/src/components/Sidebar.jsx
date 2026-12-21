import { useMemo, useState } from "react";

export default function Sidebar({ notes, open, activeNoteId, onSelectNote, onTogglePin, onExport }) {
  const [recentsOpen, setRecentsOpen] = useState(true);

  const ordered = useMemo(() => {
    const sorted = [...notes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [...sorted.filter((n) => n.pinned), ...sorted.filter((n) => !n.pinned)];
  }, [notes]);

  if (!open) return null;

  return (
    <aside className="sidebar" aria-label="Notes history">
      <button
        type="button"
        className="sidebar-section-btn"
        onClick={() => setRecentsOpen((v) => !v)}
        aria-expanded={recentsOpen}
      >
        <span>Recents</span>
        <span className={`sidebar-chevron${recentsOpen ? " open" : ""}`}>⌄</span>
      </button>

      {recentsOpen && (
        <ul className="sidebar-list">
          {ordered.length === 0 && <li className="sidebar-empty">No notes yet</li>}
          {ordered.map((n) => (
            <li key={n.id}>
              <div
                role="button"
                tabIndex={0}
                className={`sidebar-item${activeNoteId === n.id ? " active" : ""}`}
                onClick={() => onSelectNote(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectNote(n);
                  }
                }}
              >
                <span className="sidebar-title">{n.title}</span>
                <button
                  type="button"
                  className={`sidebar-pin${n.pinned ? " pinned" : ""}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePin(n);
                  }}
                  title={n.pinned ? "Unpin note" : "Pin note"}
                  aria-label={n.pinned ? "Unpin note" : "Pin note"}
                >
                  📌
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {notes.length > 0 && (
        <div className="sidebar-footer">
          <button type="button" className="btn ghost sidebar-export" onClick={onExport}>
            Export Markdown (.md)
          </button>
        </div>
      )}
    </aside>
  );
}
