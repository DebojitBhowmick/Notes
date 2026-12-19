import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth.jsx";
import { createNote, deleteNote, getNotes } from "../api";
import Composer from "../components/Composer.jsx";
import NoteEntry from "../components/NoteEntry.jsx";
import Calender, { toDateKey } from "../components/Calender.jsx";

export default function Notes() {
  const { username, logout } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    getNotes()
      .then((data) => setNotes(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(title, content) {
    const note = await createNote(title, content);
    setNotes((prev) => [note, ...prev]);
  }

  async function handleDelete(id) {
    await deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  const visible = useMemo(() => {
  const q = query.trim().toLowerCase();
  return [...notes]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .filter((n) => {
      if (selectedDate && toDateKey(n.created_at) !== selectedDate) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    });
}, [notes, query, selectedDate]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (!q) return sorted;
    return sorted.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
  }, [notes, query]);
<Composer onSave = {handleSave} />
  <Calender notes = {notes} selectedDate = {selectedDate} onSelectedDate = {setSelectedDate} />
  return (
    <>
      <header className="topbar">
        <h1 className="brand">Notebook</h1>
        <div className="topbar-user">
          <span>{username}</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="page">
        <Composer onSave={handleSave} />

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
            <p className="muted empty">No notes match “{query}”.</p>
          )}

          {visible.map((n) => (
            <NoteEntry key={n.id} note={n} onDelete={handleDelete} />
          ))}
        </section>
      </main>
    </>
  );
}
