import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth.jsx";
import { createNote, deleteNote, getNotes } from "../api";
import Composer from "../components/Composer.jsx";
import NoteEntry from "../components/NoteEntry.jsx";
import Calender, { noteDateKey } from "../components/Calender.jsx";
import Clock from "../components/Clock.jsx";
import Sidebar from "../components/Sidebar.jsx";

export default function Notes() {
  const { username, logout } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNoteId, setActiveNoteId] = useState(null);

  useEffect(() => {
    getNotes()
      .then((data) => setNotes(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(title, content, noteDate) {
    const note = await createNote(title, content, noteDate);
    setNotes((prev) => [note, ...prev]);
  }

  async function handleDelete(id) {
    await deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeNoteId === id) setActiveNoteId(null);
  }

  function handlePickHistory(note) {
    setActiveNoteId(note.id);
    setSelectedDate("");
    setQuery("");
    window.requestAnimationFrame(() => {
      document.getElementById(`note-${note.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .filter((n) => {
        if (selectedDate && noteDateKey(n) !== selectedDate) return false;
        if (!q) return true;
        return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      });
  }, [notes, query, selectedDate]);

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
        />

        <main className="page">
          <Composer onSave={handleSave} selectedDate={selectedDate} />
          <Calender notes={notes} selectedDate={selectedDate} onSelectDate={setSelectedDate} />

          <section aria-label="Your notes">
            {notes.length > 0 && (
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
            )}

            {error && <p className="error" role="alert">{error}</p>}
            {loading && <p className="muted">Loading your notes…</p>}
            {!loading && !error && notes.length === 0 && (
              <p className="muted empty">No notes yet. Write your first one above.</p>
            )}
            {!loading && notes.length > 0 && visible.length === 0 && (
              <p className="muted empty">
                {query ? `No notes match “${query}”.` : "No notes for this date."}
              </p>
            )}

            {visible.map((n) => (
              <NoteEntry key={n.id} note={n} onDelete={handleDelete} />
            ))}
          </section>
        </main>
      </div>
    </>
  );
}
