import { useMemo, useState } from "react";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthFmt = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

export function toDateKey(input) {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function noteDateKey(note) {
  return note.note_date || toDateKey(note.created_at);
}

export default function Calendar({ notes, selectedDate, onSelectDate }) {
  const now = new Date();
  const [view, setView] = useState(() => ({ year: now.getFullYear(), month: now.getMonth() }));

  const countsByDate = useMemo(() => {
    const map = {};
    for (const note of notes) {
      const key = noteDateKey(note);
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [notes]);

  const cells = useMemo(() => {
    const firstDay = new Date(view.year, view.month, 1).getDay();
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const list = Array(firstDay).fill(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push(new Date(view.year, view.month, day));
    }
    return list;
  }, [view]);

  const todayKey = toDateKey(now);
  const title = monthFmt.format(new Date(view.year, view.month, 1));

  function shiftMonth(delta) {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  return (
    <section className="calendar" aria-label="Notes calendar">
      <div className="calendar-head">
        <h2>{title}</h2>
        <div className="calendar-nav">
          {selectedDate && (
            <button type="button" className="btn ghost" onClick={() => onSelectDate("")}>
              All dates
            </button>
          )}
          <button type="button" className="btn ghost" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            ‹
          </button>
          <button type="button" className="btn ghost" onClick={() => shiftMonth(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday">{day}</div>
        ))}
        {cells.map((date, idx) => {
          if (!date) return <div key={`empty-${idx}`} />;
          const key = toDateKey(date);
          const count = countsByDate[key] || 0;
          const active = selectedDate === key;
          const isToday = todayKey === key;
          return (
            <button
              key={key}
              type="button"
              className={`calendar-day${active ? " active" : ""}${isToday ? " today" : ""}`}
              onClick={() => onSelectDate(active ? "" : key)}
              aria-pressed={active}
            >
              <span>{date.getDate()}</span>
              {count > 0 && <span className="calendar-dot" title={`${count} note(s)`} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
