import { lazy, Suspense, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import { COURSES } from "../data/coursesData";
import "../styles/learning.css";
import "../styles/progress.css";

const LearningResources = lazy(() => import("../components/LearningResources"));
const CUSTOM_TOPICS_KEY = "studyflix_resource_custom_topics_v1";

function loadCustomTopics() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_TOPICS_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((t) => typeof t === "string" && t.trim()) : [];
  } catch {
    return [];
  }
}

function readCombinedNotepads(customTopics) {
  let general = "";
  let courseNotes = {};
  let customNotes = {};
  try {
    const rawGen = JSON.parse(localStorage.getItem("studyflix_notepad_v1") || "{}");
    if (rawGen && typeof rawGen === "object" && typeof rawGen.General === "string") {
      general = rawGen.General;
    }
  } catch {
    /* ignore */
  }
  try {
    const rawCourse = JSON.parse(localStorage.getItem("studyflix_course_notes_v1") || "{}");
    if (rawCourse && typeof rawCourse === "object" && !Array.isArray(rawCourse)) {
      courseNotes = rawCourse;
    }
  } catch {
    /* ignore */
  }
  try {
    const rawCustom = JSON.parse(localStorage.getItem("studyflix_custom_resource_notes_v1") || "{}");
    if (rawCustom && typeof rawCustom === "object" && !Array.isArray(rawCustom)) {
      customNotes = rawCustom;
    }
  } catch {
    /* ignore */
  }

  return [
    { id: "General", label: "General Study Notes", source: "general", text: general },
    ...COURSES.map((c) => ({
      id: c.id,
      label: c.title,
      source: "course",
      text: typeof courseNotes[c.id] === "string" ? courseNotes[c.id] : ""
    })),
    ...customTopics.map((topic) => ({
      id: `custom:${topic}`,
      label: topic,
      source: "custom",
      text: typeof customNotes[topic] === "string" ? customNotes[topic] : ""
    }))
  ];
}

function Progress() {
  const [canManageResources] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("studyflix_user") || "null");
      return savedUser?.role === "Administrator";
    } catch {
      return false;
    }
  });
  const [customTopics, setCustomTopics] = useState(() => loadCustomTopics());
  const [notepads, setNotepads] = useState(() => readCombinedNotepads(loadCustomTopics()));
  const [activeNoteId, setActiveNoteId] = useState("General");
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customTopicInput, setCustomTopicInput] = useState("");

  const activeNote = useMemo(
    () => notepads.find((n) => n.id === activeNoteId) || notepads[0],
    [notepads, activeNoteId]
  );

  const handleSelectNotepad = (value) => {
    if (value === "__add_custom__") {
      setIsAddingCustom(true);
      return;
    }
    setIsAddingCustom(false);
    setActiveNoteId(value);
  };

  const handleAddCustomTopic = (e) => {
    e.preventDefault();
    const trimmed = customTopicInput.trim();
    if (!trimmed) return;
    const nextTopics = customTopics.includes(trimmed)
      ? customTopics
      : [...customTopics, trimmed];
    setCustomTopics(nextTopics);
    try {
      localStorage.setItem(CUSTOM_TOPICS_KEY, JSON.stringify(nextTopics));
    } catch {
      /* ignore */
    }
    setNotepads(readCombinedNotepads(nextTopics));
    setActiveNoteId(`custom:${trimmed}`);
    setCustomTopicInput("");
    setIsAddingCustom(false);
  };

  const handleEditCombinedNote = (value) => {
    setNotepads((prev) =>
      prev.map((item) => (item.id === activeNote.id ? { ...item, text: value } : item))
    );
    try {
      if (activeNote.source === "general") {
        const existing = JSON.parse(localStorage.getItem("studyflix_notepad_v1") || "{}");
        localStorage.setItem(
          "studyflix_notepad_v1",
          JSON.stringify({ ...(existing || {}), General: value })
        );
      } else if (activeNote.source === "course") {
        const existing = JSON.parse(localStorage.getItem("studyflix_course_notes_v1") || "{}");
        localStorage.setItem(
          "studyflix_course_notes_v1",
          JSON.stringify({ ...(existing || {}), [activeNote.id]: value })
        );
      } else {
        const topicKey = activeNote.label;
        const existing = JSON.parse(localStorage.getItem("studyflix_custom_resource_notes_v1") || "{}");
        localStorage.setItem(
          "studyflix_custom_resource_notes_v1",
          JSON.stringify({ ...(existing || {}), [topicKey]: value })
        );
      }
    } catch {
      /* ignore */
    }
  };

  const handleExportActiveNote = () => {
    if (!activeNote?.text?.trim()) return;
    const blob = new Blob([activeNote.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeNote.id.replace("custom:", "")}-notes.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="studyflix-page">
      <Navbar />

      <main className="sf-content">
        <header className="sf-page-header">
          <div className="sf-page-badge">
            <span className="sf-pulse-dot"></span>
            StudyFlix Resources
          </div>
          <h1 className="sf-page-title">Learning Resources & Notepads</h1>
          <p className="sf-page-subtitle">
            Browse curated study PDFs, references, and all your topic notepads in one place.
          </p>
        </header>

        {/* Combined Notepads from Learning & Courses */}
        <section className="sf-combined-notepads" aria-label="Combined Study Notepads">
          <div className="sf-section-header-wrap">
            <h2 className="sf-section-title">Combined Notepads</h2>
            <select
              className="sf-course-select"
              value={isAddingCustom ? "__add_custom__" : activeNote?.id}
              onChange={(e) => handleSelectNotepad(e.target.value)}
              aria-label="Select course or topic notepad"
            >
              {notepads.map((pad) => (
                <option key={pad.id} value={pad.id}>
                  {pad.label}
                  {pad.text.trim() ? " (has notes)" : ""}
                </option>
              ))}
              <option value="__add_custom__">+ Create Custom Type...</option>
            </select>
          </div>

          {isAddingCustom && (
            <form className="sf-custom-topic-form" onSubmit={handleAddCustomTopic}>
              <input
                type="text"
                value={customTopicInput}
                onChange={(e) => setCustomTopicInput(e.target.value)}
                placeholder="Enter custom topic or note type..."
                aria-label="Custom notepad type"
                maxLength={60}
              />
              <button type="submit" className="sf-btn-view-course sf-btn-enroll">
                Create
              </button>
              <button
                type="button"
                className="sf-btn-unenroll"
                onClick={() => setIsAddingCustom(false)}
              >
                Cancel
              </button>
            </form>
          )}

          <div className="sf-course-notepad-card">
            <div className="sf-course-notepad-header">
              <div>
                <span className="sf-tool-kicker">Topic Notepad</span>
                <h3>{activeNote?.label}</h3>
              </div>
              <button
                type="button"
                className="sf-btn-view-course sf-btn-enroll"
                onClick={handleExportActiveNote}
                disabled={!activeNote?.text?.trim()}
              >
                Export .txt
              </button>
            </div>
            <textarea
              className="sf-course-notepad-textarea"
              value={activeNote?.text || ""}
              onChange={(e) => handleEditCombinedNote(e.target.value)}
              placeholder={`Write or review your ${activeNote?.label} notes here...`}
              aria-label={`${activeNote?.label} notepad`}
            />
          </div>
        </section>

        <div className="sf-resources-divider" />

        <Suspense fallback={<p>Loading resources…</p>}>
          <LearningResources canManage={canManageResources} />
        </Suspense>
      </main>
    </div>
  );
}

export default Progress;