import { useMemo, useState } from "react";

const PIN_KEY = "pinned_note_ids";

function loadPins() {
  try {
    return JSON.parse(localStorage.getItem(PIN_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function Sidebar({ notes, open, activeNoteId, onSelectNote }) {
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [pinnedIds, setPinnedIds] = useState(loadPins);

  function togglePin(e, id) {
    e.stopPropagation();
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      localStorage.setItem(PIN_KEY, JSON.stringify(next));
      return next;
    });
  }

  const ordered = useMemo(() => {
    const sorted = [...notes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [
      ...sorted.filter((n) => pinnedIds.includes(n.id)),
      ...sorted.filter((n) => !pinnedIds.includes(n.id)),
    ];
  }, [notes, pinnedIds]);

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
          {ordered.map((n) => {
            const pinned = pinnedIds.includes(n.id);
            return (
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
                    className={`sidebar-pin${pinned ? " pinned" : ""}`}
                    onClick={(e) => togglePin(e, n.id)}
                    title={pinned ? "Unpin note" : "Pin note"}
                    aria-label={pinned ? "Unpin note" : "Pin note"}
                  >
                    📌
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
