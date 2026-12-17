import { useEffect, useState } from "react";
import { COURSES } from "../data/coursesData";
import "./StudyTools.css";

const FOCUS_PRESETS = [
  { id: "focus-25", label: "25m Focus", minutes: 25, isBreak: false },
  { id: "focus-15", label: "15m Sprint", minutes: 15, isBreak: false },
  { id: "break-5", label: "5m Break", minutes: 5, isBreak: true }
];

const DEFAULT_WEEKLY_TASKS = [
  { id: "wk-1", text: "Complete 2 course modules", done: false },
  { id: "wk-2", text: "Practise 1 AI quiz set", done: false },
  { id: "wk-3", text: "Review subject notes", done: false }
];

const FOCUS_STORAGE_KEY = "studyflix_focus_sessions";
const CHECKLIST_STORAGE_KEY = "studyflix_weekly_checklist";
const NOTEPAD_STORAGE_KEY = "studyflix_notepad_v1";
const NOTEPAD_SUBJECTS_KEY = "studyflix_notepad_subjects_v1";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadFocusSessions() {
  try {
    const raw = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) || "{}");
    return raw.date === getTodayKey() && Number.isFinite(raw.count) ? raw.count : 0;
  } catch {
    return 0;
  }
}

function loadChecklist() {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return DEFAULT_WEEKLY_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_WEEKLY_TASKS;
  } catch {
    return DEFAULT_WEEKLY_TASKS;
  }
}

function loadNotesMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTEPAD_STORAGE_KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

function loadCustomSubjects() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTEPAD_SUBJECTS_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((s) => typeof s === "string" && s.trim()) : [];
  } catch {
    return [];
  }
}

export default function StudyTools() {
  // 1. Focus Timer & Stopwatch State
  const [timerMode, setTimerMode] = useState("focus-25"); // preset id | "custom" | "stopwatch"
  const activePreset =
    FOCUS_PRESETS.find((p) => p.id === timerMode) || null;
  const [customMinutes, setCustomMinutes] = useState("45");
  const [customTotalSeconds, setCustomTotalSeconds] = useState(45 * 60);
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_PRESETS[0].minutes * 60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsToday, setSessionsToday] = useState(() => loadFocusSessions());

  const isStopwatch = timerMode === "stopwatch";
  const isCustomTimer = timerMode === "custom";
  const totalTimerSeconds = activePreset
    ? activePreset.minutes * 60
    : customTotalSeconds;

  useEffect(() => {
    if (!isRunning) return undefined;

    const intervalId = window.setInterval(() => {
      if (isStopwatch) {
        setStopwatchSeconds((prev) => prev + 1);
        return;
      }

      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (!activePreset?.isBreak) {
            setSessionsToday((count) => {
              const next = count + 1;
              try {
                localStorage.setItem(
                  FOCUS_STORAGE_KEY,
                  JSON.stringify({ date: getTodayKey(), count: next })
                );
              } catch {
                /* ignore storage errors */
              }
              return next;
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isRunning, isStopwatch, activePreset]);

  const handleSelectPreset = (preset) => {
    setIsRunning(false);
    setTimerMode(preset.id);
    setSecondsLeft(preset.minutes * 60);
  };

  const handleSelectCustomMode = () => {
    setIsRunning(false);
    setTimerMode("custom");
    const mins = Math.max(1, Math.min(240, Number(customMinutes) || 45));
    setCustomTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const handleApplyCustomMinutes = (e) => {
    e.preventDefault();
    const mins = Math.max(1, Math.min(240, Number(customMinutes) || 1));
    setIsRunning(false);
    setCustomMinutes(String(mins));
    setCustomTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const handleSelectStopwatch = () => {
    setIsRunning(false);
    setTimerMode("stopwatch");
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    if (isStopwatch) {
      setStopwatchSeconds(0);
    } else {
      setSecondsLeft(totalTimerSeconds);
    }
  };

  const timerProgress = isStopwatch
    ? (stopwatchSeconds % 60) * (100 / 60)
    : totalTimerSeconds > 0
      ? Math.round(((totalTimerSeconds - secondsLeft) / totalTimerSeconds) * 100)
      : 0;

  // 2. Weekly Checklist State
  const [tasks, setTasks] = useState(() => loadChecklist());
  const [newTaskText, setNewTaskText] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      /* ignore storage errors */
    }
  }, [tasks]);

  const handleAddTask = (e) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      ...prev,
      { id: `wk-${Date.now()}`, text: trimmed, done: false }
    ]);
    setNewTaskText("");
  };

  const handleToggleTask = (id) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  };

  const handleDeleteTask = (id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  const handleClearCompleted = () => {
    setTasks((prev) => prev.filter((task) => !task.done));
  };

  const completedTasksCount = tasks.filter((t) => t.done).length;
  const weeklyPercent = tasks.length
    ? Math.round((completedTasksCount / tasks.length) * 100)
    : 0;

  // 3. Study Notepad State
  const [noteSubject, setNoteSubject] = useState("General");
  const [customSubjects, setCustomSubjects] = useState(() => loadCustomSubjects());
  const [isAddingCustomSubject, setIsAddingCustomSubject] = useState(false);
  const [customSubjectInput, setCustomSubjectInput] = useState("");
  const [notesMap, setNotesMap] = useState(() => loadNotesMap());
  const currentNote = notesMap[noteSubject] || "";

  const allNoteSubjects = [
    "General",
    ...COURSES.map((c) => c.title),
    ...customSubjects.filter(
      (s) => s !== "General" && !COURSES.some((c) => c.title === s)
    )
  ];

  const handleSelectNoteSubject = (value) => {
    if (value === "__add_custom__") {
      setIsAddingCustomSubject(true);
      return;
    }
    setIsAddingCustomSubject(false);
    setNoteSubject(value);
  };

  const handleAddCustomSubject = (e) => {
    e.preventDefault();
    const trimmed = customSubjectInput.trim();
    if (!trimmed) return;
    if (!allNoteSubjects.includes(trimmed)) {
      const updated = [...customSubjects, trimmed];
      setCustomSubjects(updated);
      try {
        localStorage.setItem(NOTEPAD_SUBJECTS_KEY, JSON.stringify(updated));
      } catch {
        /* ignore storage errors */
      }
    }
    setNoteSubject(trimmed);
    setCustomSubjectInput("");
    setIsAddingCustomSubject(false);
  };

  const handleNoteChange = (value) => {
    const updated = { ...notesMap, [noteSubject]: value };
    setNotesMap(updated);
    try {
      localStorage.setItem(NOTEPAD_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore storage errors */
    }
  };

  const handleExportNote = () => {
    if (!currentNote.trim()) return;
    const blob = new Blob([currentNote], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `studyflix-${noteSubject.toLowerCase().replace(/\s+/g, "-")}-notes.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const wordCount = currentNote.trim()
    ? currentNote.trim().split(/\s+/).length
    : 0;

  return (
    <section className="sf-tools-section" aria-label="Study Workspace Tools">
      <div className="sf-section-header-wrap">
        <h2 className="sf-section-title">Study Workspace</h2>
        <span className="sf-tools-subtitle">
          Stay focused, track weekly goals, and keep quick notes.
        </span>
      </div>

      <div className="sf-tools-grid">
        {/* 1. Focus Timer */}
        <article className="sf-tool-card">
          <div className="sf-tool-header">
            <div>
              <span className="sf-tool-kicker">Focus Timer</span>
              <h3>Deep Work Session</h3>
            </div>
            <span className="sf-tool-badge">
              {sessionsToday} {sessionsToday === 1 ? "session" : "sessions"} today
            </span>
          </div>

          <div className="sf-timer-presets" role="group" aria-label="Timer modes">
            {FOCUS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`sf-timer-preset-btn ${timerMode === preset.id ? "active" : ""}`}
                onClick={() => handleSelectPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className={`sf-timer-preset-btn ${isCustomTimer ? "active" : ""}`}
              onClick={handleSelectCustomMode}
            >
              Custom
            </button>
            <button
              type="button"
              className={`sf-timer-preset-btn ${isStopwatch ? "active" : ""}`}
              onClick={handleSelectStopwatch}
            >
              Stopwatch
            </button>
          </div>

          {isCustomTimer && (
            <form className="sf-custom-timer-form" onSubmit={handleApplyCustomMinutes}>
              <input
                type="number"
                min="1"
                max="240"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                aria-label="Custom timer minutes"
              />
              <span>min</span>
              <button type="submit" className="sf-tool-btn-secondary">
                Set
              </button>
            </form>
          )}

          <div className="sf-timer-display" aria-live="polite">
            {formatClock(isStopwatch ? stopwatchSeconds : secondsLeft)}
          </div>

          <div className="sf-progress-track">
            <div
              className="sf-progress-fill"
              style={{ width: `${timerProgress}%` }}
            />
          </div>

          <div className="sf-timer-controls">
            <button
              type="button"
              className="sf-tool-btn-primary"
              onClick={() => setIsRunning((prev) => !prev)}
            >
              {isRunning
                ? "Pause"
                : isStopwatch
                  ? stopwatchSeconds > 0
                    ? "Resume"
                    : "Start Stopwatch"
                  : secondsLeft === 0
                    ? "Restart"
                    : "Start Focus"}
            </button>
            <button
              type="button"
              className="sf-tool-btn-secondary"
              onClick={handleResetTimer}
            >
              Reset
            </button>
          </div>
        </article>

        {/* 2. Weekly Checklist Bar & Custom Inputs */}
        <article className="sf-tool-card">
          <div className="sf-tool-header">
            <div>
              <span className="sf-tool-kicker">Weekly Checklist</span>
              <h3>This Week&apos;s Goals</h3>
            </div>
            <span className="sf-tool-badge">
              {completedTasksCount}/{tasks.length} done ({weeklyPercent}%)
            </span>
          </div>

          <div className="sf-progress-track" aria-label={`Weekly progress ${weeklyPercent}%`}>
            <div
              className="sf-progress-fill"
              style={{ width: `${weeklyPercent}%` }}
            />
          </div>

          <form className="sf-checklist-form" onSubmit={handleAddTask}>
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add a custom weekly goal..."
              aria-label="Add a custom weekly goal"
              maxLength={120}
            />
            <button type="submit" className="sf-tool-btn-primary">
              Add
            </button>
          </form>

          <ul className="sf-checklist-list">
            {tasks.length === 0 ? (
              <li className="sf-checklist-empty">
                No goals yet. Add one above!
              </li>
            ) : (
              tasks.map((task) => (
                <li
                  key={task.id}
                  className={`sf-checklist-item ${task.done ? "done" : ""}`}
                >
                  <label>
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => handleToggleTask(task.id)}
                    />
                    <span>{task.text}</span>
                  </label>
                  <button
                    type="button"
                    className="sf-checklist-delete"
                    aria-label={`Delete ${task.text}`}
                    onClick={() => handleDeleteTask(task.id)}
                  >
                    ×
                  </button>
                </li>
              ))
            )}
          </ul>

          {completedTasksCount > 0 && (
            <button
              type="button"
              className="sf-tool-link-btn"
              onClick={handleClearCompleted}
            >
              Clear completed
            </button>
          )}
        </article>

        {/* 3. Study Notepad */}
        <article className="sf-tool-card sf-tool-card-notepad">
          <div className="sf-tool-header">
            <div>
              <span className="sf-tool-kicker">Notepad</span>
              <h3>Quick Study Notes</h3>
            </div>
            <select
              className="sf-notepad-select"
              value={isAddingCustomSubject ? "__add_custom__" : noteSubject}
              onChange={(e) => handleSelectNoteSubject(e.target.value)}
              aria-label="Select subject for notes"
            >
              {allNoteSubjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
              <option value="__add_custom__">+ Add Custom Topic...</option>
            </select>
          </div>

          {isAddingCustomSubject && (
            <form className="sf-checklist-form" onSubmit={handleAddCustomSubject}>
              <input
                type="text"
                value={customSubjectInput}
                onChange={(e) => setCustomSubjectInput(e.target.value)}
                placeholder="Enter custom topic name..."
                aria-label="Custom notepad topic name"
                maxLength={60}
              />
              <button type="submit" className="sf-tool-btn-primary">
                Add
              </button>
              <button
                type="button"
                className="sf-tool-btn-secondary"
                onClick={() => setIsAddingCustomSubject(false)}
              >
                Cancel
              </button>
            </form>
          )}

          <textarea
            className="sf-notepad-textarea"
            value={currentNote}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder={`Write your ${noteSubject} notes here... (auto-saved)`}
            aria-label={`${noteSubject} study notes`}
          />

          <div className="sf-notepad-footer">
            <span className="sf-notepad-meta">
              {wordCount} {wordCount === 1 ? "word" : "words"} • Auto-saved
            </span>
            <div className="sf-notepad-actions">
              <button
                type="button"
                className="sf-tool-btn-secondary"
                onClick={() => handleNoteChange("")}
                disabled={!currentNote}
              >
                Clear
              </button>
              <button
                type="button"
                className="sf-tool-btn-primary"
                onClick={handleExportNote}
                disabled={!currentNote.trim()}
              >
                Export .txt
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
