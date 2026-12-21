import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth.jsx";
import { createNote, deleteNote, getNotes, updateNote } from "../api";
import Composer from "../components/Composer.jsx";
import NoteEntry from "../components/NoteEntry.jsx";
import Calender, { noteDateKey, toDateKey } from "../components/Calender.jsx";
import Clock from "../components/Clock.jsx";
import Sidebar from "../components/Sidebar.jsx";

export default function Notes({ theme, onToggleTheme, snowEnabled, onToggleSnow }) {
  const { username, logout } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [viewFilter, setViewFilter] = useState("all");
  const [selectedTag, setSelectedTag] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNoteId, setActiveNoteId] = useState(null);

  useEffect(() => {
    getNotes()
      .then((data) => setNotes(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(title, content, opts) {
    const note = await createNote(title, content, opts);
    setNotes((prev) => [note, ...prev]);
  }

  async function handleUpdate(id, fields) {
    const updated = await updateNote(id, fields);
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
  }

  async function handleDelete(id) {
    await deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeNoteId === id) setActiveNoteId(null);
  }

  function handleTogglePin(note) {
    return handleUpdate(note.id, { pinned: !note.pinned });
  }

  function handlePickHistory(note) {
    setActiveNoteId(note.id);
    setSelectedDate("");
    setViewFilter("all");
    setSelectedTag("");
    setQuery("");
    window.requestAnimationFrame(() => {
      document.getElementById(`note-${note.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function handleExportMarkdown() {
    const md = notes
      .map((n) => {
        const meta = [`Date: ${noteDateKey(n)}`, n.tag ? `Tag: ${n.tag}` : "", n.pinned ? "Pinned" : ""]
          .filter(Boolean)
          .join(" | ");
        return `# ${n.title}\n_${meta}_\n\n${n.content}\n`;
      })
      .join("\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `notebook-${toDateKey(new Date())}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const tags = useMemo(() => {
    const unique = new Set(notes.map((n) => n.tag).filter(Boolean));
    return [...unique].sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const today = toDateKey(new Date());
    return [...notes]
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return new Date(b.created_at) - new Date(a.created_at);
      })
      .filter((n) => {
        const dKey = noteDateKey(n);
        if (selectedDate && dKey !== selectedDate) return false;
        if (viewFilter === "today" && dKey !== today) return false;
        if (viewFilter === "upcoming" && dKey <= today) return false;
        if (viewFilter === "pinned" && !n.pinned) return false;
        if (selectedTag && n.tag !== selectedTag) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.tag || "").toLowerCase().includes(q)
        );
      });
  }, [notes, query, selectedDate, viewFilter, selectedTag]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn ghost"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen}
            aria-label="Toggle history sidebar"
          >
            ☰
          </button>
          <h1 className="brand">Notebook</h1>
        </div>
        <Clock />
        <div className="topbar-user">
          <button
            type="button"
            className={`btn ghost icon-btn${snowEnabled ? " active-chip" : ""}`}
            onClick={onToggleSnow}
            aria-pressed={snowEnabled}
            title={snowEnabled ? "Turn snowfall off" : "Turn snowfall on"}
            aria-label="Toggle snowfall"
          >
            ❄
          </button>
          <button
            type="button"
            className="btn ghost icon-btn"
            onClick={onToggleTheme}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <span>{username}</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="workspace">
        <Sidebar
          notes={notes}
          open={sidebarOpen}
          activeNoteId={activeNoteId}
          onSelectNote={handlePickHistory}
          onTogglePin={handleTogglePin}
          onExport={handleExportMarkdown}
        />

        <main className="page">
          <Composer onSave={handleSave} selectedDate={selectedDate} />
          <Calender notes={notes} selectedDate={selectedDate} onSelectDate={setSelectedDate} />

          <section aria-label="Your notes">
            {notes.length > 0 && (
              <>
                <div className="filter-chips" role="group" aria-label="Quick filters">
                  {[
                    ["all", "All"],
                    ["today", "Today"],
                    ["upcoming", "Upcoming"],
                    ["pinned", "Pinned"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`chip${viewFilter === id && !selectedTag ? " active" : ""}`}
                      onClick={() => {
                        setViewFilter(id);
                        if (id === "all") setSelectedTag("");
                      }}
                    >
                      {label}
                    </button>
                  ))}
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`chip${selectedTag === tag ? " active" : ""}`}
                      onClick={() => setSelectedTag((prev) => (prev === tag ? "" : tag))}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <div className="searchbar">
                  <input
                    type="search"
                    placeholder="Search your notes"
                    aria-label="Search your notes"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <span>{visible.length} of {notes.length}</span>
                </div>
              </>
            )}

            {error && <p className="error" role="alert">{error}</p>}
            {loading && <p className="muted">Loading your notes…</p>}
            {!loading && !error && notes.length === 0 && (
              <p className="muted empty">No notes yet. Write your first one above.</p>
            )}
            {!loading && notes.length > 0 && visible.length === 0 && (
              <p className="muted empty">
                {query ? `No notes match “${query}”.` : "No notes match the active filter."}
              </p>
            )}

            {visible.map((n) => (
              <NoteEntry
                key={n.id}
                note={n}
                onDelete={handleDelete}
                onUpdate={handleUpdate}
              />
            ))}
          </section>
        </main>
      </div>
    </>
  );
}
