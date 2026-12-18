import { useEffect, useMemo, useState } from "react";
import "./StudyCalendar.css";

const REMINDERS_STORAGE_KEY = "studyflix_calendar_reminders_v1";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function loadReminders() {
  try {
    const raw = JSON.parse(localStorage.getItem(REMINDERS_STORAGE_KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

function formatReminderCountdown(dateKey) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateKey.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1) return `In ${diffDays} days`;
  if (diffDays === -1) return "Yesterday";
  return `${Math.abs(diffDays)} days ago`;
}

export default function StudyCalendar() {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [remindersMap, setRemindersMap] = useState(() => loadReminders());
  const [reminderInput, setReminderInput] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(remindersMap));
    } catch {
      /* ignore storage errors */
    }
  }, [remindersMap]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) {
    calendarCells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    calendarCells.push(day);
  }

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedReminders = remindersMap[selectedDateKey] || [];

  const handleAddReminder = (e) => {
    e.preventDefault();
    const trimmed = reminderInput.trim();
    if (!trimmed) return;
    setRemindersMap((prev) => ({
      ...prev,
      [selectedDateKey]: [
        ...(prev[selectedDateKey] || []),
        { id: `rem-${Date.now()}`, text: trimmed }
      ]
    }));
    setReminderInput("");
  };

  const handleDeleteReminder = (id) => {
    setRemindersMap((prev) => {
      const remaining = (prev[selectedDateKey] || []).filter((r) => r.id !== id);
      const next = { ...prev };
      if (remaining.length === 0) {
        delete next[selectedDateKey];
      } else {
        next[selectedDateKey] = remaining;
      }
      return next;
    });
  };

  return (
    <section id="study-calendar" className="sf-calendar-section" aria-label="Study Calendar and Reminders">
      <div className="sf-section-header-wrap">
        <h2 className="sf-section-title">Study Calendar & Reminders</h2>
        <span className="sf-tools-subtitle">
          Select any date to mark study reminders and exam deadlines.
        </span>
      </div>

      <div className="sf-calendar-layout">
        <div className="sf-calendar-card">
          <div className="sf-calendar-header">
            <button
              type="button"
              className="sf-calendar-nav-btn"
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              ‹
            </button>
            <h3>{monthLabel}</h3>
            <button
              type="button"
              className="sf-calendar-nav-btn"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="sf-calendar-weekdays">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="sf-calendar-grid">
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <span key={`empty-${idx}`} className="sf-calendar-empty" />;
              }
              const key = toDateKey(viewYear, viewMonth, day);
              const hasReminders = (remindersMap[key] || []).length > 0;
              const isSelected = key === selectedDateKey;
              const isToday = key === todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDateKey(key)}
                  className={`sf-calendar-day ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}`}
                  aria-label={`${key}${hasReminders ? `, ${remindersMap[key].length} reminders` : ""}`}
                  aria-pressed={isSelected}
                >
                  <span>{day}</span>
                  {hasReminders && <span className="sf-calendar-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sf-calendar-reminders-card">
          <div className="sf-tool-header">
            <div>
              <span className="sf-tool-kicker">Reminders</span>
              <h3>{selectedDateKey}</h3>
            </div>
            <span className="sf-tool-badge">
              {selectedReminders.length}{" "}
              {selectedReminders.length === 1 ? "reminder" : "reminders"}
            </span>
          </div>

          <form className="sf-checklist-form" onSubmit={handleAddReminder}>
            <input
              type="text"
              value={reminderInput}
              onChange={(e) => setReminderInput(e.target.value)}
              placeholder="Add reminder for this date..."
              aria-label="Add reminder for selected date"
              maxLength={120}
            />
            <button type="submit" className="sf-tool-btn-primary">
              Mark
            </button>
          </form>

          <ul className="sf-checklist-list">
            {selectedReminders.length === 0 ? (
              <li className="sf-checklist-empty">
                No reminders on this date yet.
              </li>
            ) : (
              selectedReminders.map((rem) => (
                <li key={rem.id} className="sf-checklist-item">
                  <span>{rem.text}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                    <span className="sf-tool-badge">{formatReminderCountdown(selectedDateKey)}</span>
                    <button
                      type="button"
                      className="sf-checklist-delete"
                      onClick={() => handleDeleteReminder(rem.id)}
                      aria-label={`Delete reminder ${rem.text}`}
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
