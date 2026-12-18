import { lazy, Suspense, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import CourseCard from "../components/CourseCard";
import SyllabusChecklist from "../components/SyllabusChecklist";
import "../components/AIQuizGenerator.css";

const AIQuizGenerator = lazy(() => import("../components/AIQuizGenerator"));
import {
  COURSES,
  getCourseById,
  getCourseVideoOptions,
  getCourseVideo,
  getCourseTimestamps,
  getCourseTimestampCategories
} from "../data/coursesData";
import {
  clearCourseProgress,
  enrollCourse,
  getActualCourseProgress,
  getCourseLanguagePreference,
  getCourseTrackPreference,
  getEnrolledCourseIds,
  setCourseLanguagePreference,
  setCourseTrackPreference,
  unenrollCourse
} from "../utils/progressStorage";
import "../styles/learning.css";

export default function Course() {
  const { courseId: paramCourseId } = useParams();

  if (!paramCourseId) {
    return <CourseCatalog />;
  }

  const course = getCourseById(paramCourseId);
  return <CoursePage key={course.id} course={course} />;
}

function CourseCatalog() {
  const [enrolledIds, setEnrolledIds] = useState(() => getEnrolledCourseIds());
  const [enrollModalCourse, setEnrollModalCourse] = useState(null);
  const [modalLanguage, setModalLanguage] = useState("english");
  const [modalTrackId, setModalTrackId] = useState("");
  const [modalRestartChoice, setModalRestartChoice] = useState("continue");

  const enrolledSet = useMemo(() => new Set(enrolledIds), [enrolledIds]);
  const enrolledCourses = useMemo(
    () =>
      enrolledIds
        .map((id) => COURSES.find((c) => c.id === id))
        .filter(Boolean),
    [enrolledIds]
  );
  const exploreCourses = useMemo(
    () => COURSES.filter((course) => !enrolledSet.has(course.id)),
    [enrolledSet]
  );

  const getProgressPercent = (courseId) => getActualCourseProgress(courseId);

  const overallEnrolledProgress = useMemo(() => {
    if (!enrolledCourses.length) return 0;
    const sum = enrolledCourses.reduce(
      (acc, c) => acc + getActualCourseProgress(c.id),
      0
    );
    return Math.round(sum / enrolledCourses.length);
  }, [enrolledCourses]);

  const handleOpenEnrollModal = (courseId) => {
    const targetCourse = COURSES.find((c) => c.id === courseId);
    if (!targetCourse) return;
    const savedLang = getCourseLanguagePreference(courseId);
    const options = getCourseVideoOptions(courseId, savedLang);
    const savedTrack = getCourseTrackPreference(courseId);
    const matchingTrack = options.find((o) => o.id === savedTrack);
    setModalLanguage(savedLang);
    setModalTrackId(matchingTrack ? matchingTrack.id : options[0]?.id || "");
    setModalRestartChoice("continue");
    setEnrollModalCourse(targetCourse);
  };

  const handleModalLanguageChange = (nextLang) => {
    setModalLanguage(nextLang);
    if (!enrollModalCourse) return;
    const options = getCourseVideoOptions(enrollModalCourse.id, nextLang);
    setModalTrackId(options[0]?.id || "");
  };

  const handleConfirmEnroll = () => {
    if (!enrollModalCourse) return;
    const prevProg = getActualCourseProgress(enrollModalCourse.id);
    if (prevProg > 0 && modalRestartChoice === "restart") {
      clearCourseProgress(enrollModalCourse.id);
    }
    setCourseLanguagePreference(enrollModalCourse.id, modalLanguage);
    if (modalTrackId) {
      setCourseTrackPreference(enrollModalCourse.id, modalTrackId);
    }
    setEnrolledIds(enrollCourse(enrollModalCourse.id));
    setEnrollModalCourse(null);
  };

  const handleUnenroll = (courseId) => {
    setEnrolledIds(unenrollCourse(courseId));
  };

  const pieRadius = 46;
  const pieCircumference = 2 * Math.PI * pieRadius;
  const pieDashOffset =
    pieCircumference - (overallEnrolledProgress / 100) * pieCircumference;

  return (
    <div className="studyflix-page">
      <Navbar />

      <main className="sf-content">
        <header className="sf-page-header">
          <div className="sf-page-badge">
            <span className="sf-pulse-dot"></span>
            StudyFlix Course Catalog
          </div>
          <h1 className="sf-page-title">Pick a Course. Build a Future.</h1>
          <p className="sf-page-subtitle">
            Every new concept is another step towards who you want to become.
          </p>
        </header>

        {/* Joint Courses Progress Pie Chart & Individual Breakdown */}
        {enrolledCourses.length > 0 && (
          <section className="sf-joint-progress-card" aria-label="Joint Courses Progress">
            <div className="sf-joint-pie-wrap">
              <svg className="sf-joint-pie-svg" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  className="sf-joint-pie-track"
                  cx="60"
                  cy="60"
                  r={pieRadius}
                />
                <circle
                  className="sf-joint-pie-fill"
                  cx="60"
                  cy="60"
                  r={pieRadius}
                  strokeDasharray={pieCircumference}
                  strokeDashoffset={pieDashOffset}
                />
              </svg>
              <div className="sf-joint-pie-center">
                <strong>{overallEnrolledProgress}%</strong>
                <span>Overall</span>
              </div>
            </div>

            <div className="sf-joint-bars-list">
              <h3>Joint Courses Progress</h3>
              {enrolledCourses.map((c) => {
                const pct = getProgressPercent(c.id);
                return (
                  <div key={c.id} className="sf-joint-bar-row">
                    <div className="sf-joint-bar-meta">
                      <span>{c.title}</span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="sf-progress-track">
                      <div className="sf-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="sf-catalog-section" aria-label="My Courses">
          <div className="sf-section-header-wrap">
            <h2 className="sf-section-title">
              My Courses ({enrolledCourses.length})
            </h2>
          </div>

          {enrolledCourses.length > 0 ? (
            <div className="sf-courses-grid">
              {enrolledCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  progressPercent={getProgressPercent(course.id)}
                  onUnenroll={handleUnenroll}
                />
              ))}
            </div>
          ) : (
            <div className="sf-enrolled-empty">
              <p>
                You haven&apos;t enrolled in any courses yet. Pick a course from{" "}
                <strong>Explore More Courses</strong> below to enroll.
              </p>
            </div>
          )}
        </section>

        <section className="sf-catalog-section" aria-label="Explore More Courses">
          <div className="sf-section-header-wrap">
            <h2 className="sf-section-title">
              Explore More Courses ({exploreCourses.length})
            </h2>
          </div>

          {exploreCourses.length > 0 ? (
            <div className="sf-courses-grid">
              {exploreCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  progressPercent={getProgressPercent(course.id)}
                  onEnroll={handleOpenEnrollModal}
                />
              ))}
            </div>
          ) : (
            <div className="sf-enrolled-empty">
              <p>You&apos;re enrolled in all available courses!</p>
            </div>
          )}
        </section>
      </main>

      {/* Enrollment Modal: Choose Track & Continue/Restart if previous progress exists */}
      {enrollModalCourse && (
        <div
          className="sf-modal-backdrop"
          onClick={() => setEnrollModalCourse(null)}
        >
          <div
            className="sf-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="enroll-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="enroll-modal-title">Enroll in {enrollModalCourse.title}</h3>
            <p className="sf-modal-subtitle">
              Choose your preferred language and learning track:
            </p>

            <div className="sf-modal-lang-row" role="group" aria-label="Course language">
              <button
                type="button"
                className={`sf-modal-lang-btn ${modalLanguage === "english" ? "active" : ""}`}
                onClick={() => handleModalLanguageChange("english")}
              >
                English
              </button>
              <button
                type="button"
                className={`sf-modal-lang-btn ${modalLanguage === "hindi" ? "active" : ""}`}
                onClick={() => handleModalLanguageChange("hindi")}
              >
                Hindi (Hinglish)
              </button>
            </div>

            <div className="sf-modal-track-list">
              {getCourseVideoOptions(enrollModalCourse.id, modalLanguage).map((opt) => (
                <label
                  key={opt.id}
                  className={`sf-modal-track-option ${modalTrackId === opt.id ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="enroll-track"
                    value={opt.id}
                    checked={modalTrackId === opt.id}
                    onChange={() => setModalTrackId(opt.id)}
                  />
                  <div>
                    <strong>{opt.badge}</strong>
                    <span>{opt.title} • {opt.duration}</span>
                  </div>
                </label>
              ))}
            </div>

            {getActualCourseProgress(enrollModalCourse.id) > 0 && (
              <div className="sf-modal-resume-box">
                <p>
                  You already have{" "}
                  <strong>{getActualCourseProgress(enrollModalCourse.id)}%</strong>{" "}
                  progress in this course. Would you like to continue or start again?
                </p>
                <div className="sf-modal-resume-choices">
                  <label>
                    <input
                      type="radio"
                      name="resume-choice"
                      checked={modalRestartChoice === "continue"}
                      onChange={() => setModalRestartChoice("continue")}
                    />
                    Continue from {getActualCourseProgress(enrollModalCourse.id)}%
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="resume-choice"
                      checked={modalRestartChoice === "restart"}
                      onChange={() => setModalRestartChoice("restart")}
                    />
                    Start Again (reset to 0%)
                  </label>
                </div>
              </div>
            )}

            <div className="sf-modal-actions">
              <button
                type="button"
                className="sf-btn-unenroll"
                onClick={() => setEnrollModalCourse(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="sf-btn-view-course sf-btn-enroll"
                onClick={handleConfirmEnroll}
              >
                Confirm Enrollment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CoursePage({ course }) {
  const [language, setLanguage] = useState(() =>
    getCourseLanguagePreference(course.id)
  );

  // Available 3 video options for this course in the selected language
  const videoOptions = useMemo(
    () => getCourseVideoOptions(course.id, language),
    [course.id, language]
  );

  // Selected video option (defaults to saved enrollment preference or first option)
  const [selectedOptionId, setSelectedOptionId] = useState(
    () => getCourseTrackPreference(course.id) || videoOptions[0]?.id || null
  );

  // Derive active video object
  const activeVideo = useMemo(
    () => getCourseVideo(course, selectedOptionId, language) || videoOptions[0],
    [course, selectedOptionId, language, videoOptions]
  );

  // Cued start time, autoplay-on-seek, and click-to-load facade for fast course open
  const [activeStartSecond, setActiveStartSecond] = useState(0);
  const [autoplayOnSeek, setAutoplayOnSeek] = useState(false);
  const [seekNonce, setSeekNonce] = useState(0);
  const [isPlayerLoaded, setIsPlayerLoaded] = useState(false);

  // Per-video user rating (1-5 stars) persisted in localStorage
  const [videoRatings, setVideoRatings] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("studyflix_video_ratings_v1") || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
      return {};
    }
  });

  // Per-course notepad persisted in localStorage
  const [courseNotes, setCourseNotes] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("studyflix_course_notes_v1") || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
      return {};
    }
  });

  // Interactive Timestamps & Categories for active course
  const timestamps = useMemo(() => getCourseTimestamps(course.id), [course.id]);
  const topicCategories = useMemo(() => getCourseTimestampCategories(course.id), [course.id]);

  // Search & category filters for timestamps
  const [timestampSearch, setTimestampSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Topic suggestions for the in-course Gemini quiz generator
  const courseQuizSuggestions = useMemo(() => {
    const moduleTitles = (course.modules || [])
      .map((m) => m.title)
      .filter(Boolean)
      .slice(0, 6);
    return [course.title, ...moduleTitles];
  }, [course]);

  // Switch language (English / Hindi-Hinglish)
  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
    setCourseLanguagePreference(course.id, nextLanguage);
    const nextOptions = getCourseVideoOptions(course.id, nextLanguage);
    const nextTrackId = nextOptions[0]?.id || null;
    setSelectedOptionId(nextTrackId);
    if (nextTrackId) {
      setCourseTrackPreference(course.id, nextTrackId);
    }
    setActiveStartSecond(0);
    setAutoplayOnSeek(false);
    setIsPlayerLoaded(false);
  };

  // Switch curated video option (does not auto-play until user clicks play or a timestamp)
  const handleSelectVideoOption = (optionId) => {
    setSelectedOptionId(optionId);
    setCourseTrackPreference(course.id, optionId);
    setActiveStartSecond(0);
    setAutoplayOnSeek(false);
    setIsPlayerLoaded(false);
  };

  // Jump YouTube player to specific timestamp second and start playing automatically
  const handleJumpToTimestamp = (sec) => {
    setActiveStartSecond(sec);
    setAutoplayOnSeek(true);
    setIsPlayerLoaded(true);
    setSeekNonce((n) => n + 1);
  };

  const currentVideoRating = activeVideo?.id ? videoRatings[activeVideo.id] || 0 : 0;

  const handleRateVideo = (rating) => {
    if (!activeVideo?.id) return;
    const updated = { ...videoRatings, [activeVideo.id]: rating };
    setVideoRatings(updated);
    try {
      localStorage.setItem("studyflix_video_ratings_v1", JSON.stringify(updated));
    } catch {
      /* ignore storage errors */
    }
  };

  const currentCourseNote = courseNotes[course.id] || "";
  const courseNoteWords = currentCourseNote.trim()
    ? currentCourseNote.trim().split(/\s+/).length
    : 0;

  const handleCourseNoteChange = (value) => {
    const updated = { ...courseNotes, [course.id]: value };
    setCourseNotes(updated);
    try {
      localStorage.setItem("studyflix_course_notes_v1", JSON.stringify(updated));
    } catch {
      /* ignore storage errors */
    }
  };

  const handleExportCourseNotes = () => {
    if (!currentCourseNote.trim()) return;
    const blob = new Blob([currentCourseNote], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${course.id}-notes.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Filter timestamps based on search query and category pill
  const filteredTimestamps = useMemo(() => {
    if (!timestamps || !timestamps.length) return [];
    return timestamps.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categoryId === selectedCategory;
      const matchesSearch =
        !timestampSearch ||
        item.title.toLowerCase().includes(timestampSearch.toLowerCase()) ||
        item.time.includes(timestampSearch);
      return matchesCategory && matchesSearch;
    });
  }, [timestamps, selectedCategory, timestampSearch]);

  return (
    <div className="studyflix-page">
      <Navbar />

      {/* Course Banner / Summary Header */}
      <header className="sf-course-banner">
        <div className="sf-course-banner-top">
          <Link to="/course" className="sf-back-link">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>Back to All Courses</span>
          </Link>
        </div>

        <div className="sf-course-banner-main">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <span className="sf-category-chip">{course.category}</span>
              <span style={{ fontSize: "13px", color: "var(--muted)" }}>• {course.level}</span>
            </div>
            <h1 className="sf-course-banner-title">{course.title}</h1>
            <p className="sf-course-banner-desc">{course.tagline}</p>
          </div>

          <div className="sf-course-banner-stats">
            <div className="sf-banner-feature-badge">
              <span className="sf-pulse-dot"></span>
              <span>Single Video Course • 3 Curated Tracks</span>
            </div>
            <div style={{ marginTop: "10px", fontSize: "13px", color: "var(--muted)" }}>
              <span>Total Duration: <strong>{course.totalDuration}</strong></span>
              <span style={{ margin: "0 8px" }}>•</span>
              <span>{course.modules?.length || 6} Syllabus Modules</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Course Layout: Player + Notepad + Info (Left) & Syllabus Checklist (Right) */}
      <div className="sf-course-layout">
        {/* Left Column: Language & Learning Track Dropdown Bar, Player, Notepad, Info, Chapters */}
        <section className="sf-player-container" aria-label="Interactive Video Learning Experience">
          <div className="sf-video-top-controls">
            <div className="sf-video-control-field">
              <label htmlFor="course-language-select">Language:</label>
              <select
                id="course-language-select"
                className="sf-course-select"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                <option value="english">English</option>
                <option value="hindi">Hindi (Hinglish)</option>
              </select>
            </div>

            <div className="sf-video-control-field">
              <label htmlFor="course-track-select">Learning Track:</label>
              <select
                id="course-track-select"
                className="sf-course-select"
                value={activeVideo?.id || ""}
                onChange={(e) => handleSelectVideoOption(e.target.value)}
              >
                {videoOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.badge} — {opt.channel}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Responsive YouTube Embed Viewport (Click-to-load thumbnail facade for fast initial load) */}
          <div className="sf-video-viewport sf-youtube-viewport">
            {activeVideo?.youtubeId ? (
              isPlayerLoaded ? (
                <iframe
                  key={`${activeVideo.youtubeId}-${activeStartSecond}-${seekNonce}`}
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&rel=0&playsinline=1&start=${activeStartSecond}&autoplay=${autoplayOnSeek ? 1 : 0}`}
                  title={activeVideo.title}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="sf-youtube-iframe"
                ></iframe>
              ) : (
                <button
                  type="button"
                  className="sf-youtube-facade"
                  onClick={() => {
                    setAutoplayOnSeek(true);
                    setIsPlayerLoaded(true);
                  }}
                  aria-label={`Play ${activeVideo.title}`}
                >
                  <img
                    src={`https://i.ytimg.com/vi/${activeVideo.youtubeId}/hqdefault.jpg`}
                    alt={activeVideo.title}
                    loading="lazy"
                    className="sf-youtube-facade-img"
                  />
                  <span className="sf-youtube-play-btn" aria-hidden="true">
                    ▶
                  </span>
                </button>
              )
            ) : (
              <div className="sf-video-screen-content">
                <div className="sf-video-ep-label">Video Not Available</div>
                <h2 className="sf-video-ep-title">{activeVideo?.title}</h2>
              </div>
            )}
          </div>

          {/* Course Video Notepad (immediately under the video) */}
          <div className="sf-course-notepad-card">
            <div className="sf-course-notepad-header">
              <div>
                <span className="sf-tool-kicker">Course Notepad</span>
                <h3>Write Notes While Watching</h3>
              </div>
              <span className="sf-notepad-meta">
                {courseNoteWords} {courseNoteWords === 1 ? "word" : "words"} • Auto-saved
              </span>
            </div>
            <textarea
              className="sf-course-notepad-textarea"
              value={currentCourseNote}
              onChange={(e) => handleCourseNoteChange(e.target.value)}
              placeholder={`Jot down key takeaways for ${course.title}...`}
              aria-label={`Notes for ${course.title}`}
            />
            <div className="sf-course-notepad-actions">
              <button
                type="button"
                className="sf-btn-unenroll"
                onClick={() => handleCourseNoteChange("")}
                disabled={!currentCourseNote}
              >
                Clear
              </button>
              <button
                type="button"
                className="sf-btn-view-course sf-btn-enroll"
                onClick={handleExportCourseNotes}
                disabled={!currentCourseNote.trim()}
              >
                Export .txt
              </button>
            </div>
          </div>

          {/* Video Info under the Notepad */}
          <div className="sf-video-info-card">
            <div className="sf-video-info-header">
              <div className="sf-video-creator-group">
                <div className="sf-creator-avatar">{course.icon || "☕"}</div>
                <div>
                  <h2 className="sf-video-title">{activeVideo?.title}</h2>
                  <div className="sf-creator-subtext">
                    Creator: <strong>{activeVideo?.instructor || activeVideo?.channel}</strong>
                  </div>
                </div>
              </div>

              {/* Action Button: Open in YouTube */}
              <div className="sf-video-actions-group">
                <a
                  href={`https://www.youtube.com/watch?v=${activeVideo?.youtubeId}&t=${activeStartSecond}s`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sf-btn-video-action sf-btn-youtube-external"
                  title="Watch directly on YouTube in new tab"
                >
                  <span>Watch on YouTube</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </a>
              </div>
            </div>

            {/* Badges Bar */}
            <div className="sf-video-badges-row">
              <span className="sf-badge-pill sf-badge-track">{activeVideo?.badge}</span>
              <span className="sf-badge-pill">⏱ {activeVideo?.duration}</span>
              {activeVideo?.chaptersCount && (
                <span className="sf-badge-pill">📑 {activeVideo.chaptersCount} Chapters</span>
              )}
              <span className="sf-badge-pill">👁 {activeVideo?.views || "15M+ Views"}</span>
            </div>

            {/* Interactive Video Rating */}
            <div className="sf-video-rating-row">
              <span className="sf-video-rating-label">Rate this video:</span>
              <div className="sf-video-stars" role="group" aria-label="Rate this video">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`sf-star-btn ${currentVideoRating >= star ? "filled" : ""}`}
                    onClick={() => handleRateVideo(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    aria-pressed={currentVideoRating === star}
                  >
                    ★
                  </button>
                ))}
              </div>
              {currentVideoRating > 0 && (
                <span className="sf-video-rating-value">
                  {currentVideoRating}/5 saved
                </span>
              )}
            </div>

            {/* Comprehensive Course Description */}
            <p className="sf-video-description-text">
              {course.id === "java-programming"
                ? "Master Java from zero to advanced engineering with this comprehensive deep-dive. Covers core fundamentals (syntax, variables, data types, logic operators), Object-Oriented Programming (classes, inheritance, polymorphism, encapsulation, abstraction), graphical interfaces & games, file I/O, Generics, and modern multithreading with 71 structured code chapters."
                : activeVideo?.description}
            </p>
          </div>

          {/* Interactive Video Chapters & Timestamps Explorer */}
          {timestamps.length > 0 && (
            <div className="sf-timestamps-section">
              <div className="sf-timestamps-header">
                <div>
                  <h3 className="sf-timestamps-heading">
                    📑 Interactive Video Chapters ({timestamps.length} Topics)
                  </h3>
                  <p className="sf-timestamps-subheading">
                    Click any topic to immediately jump the video player to that chapter.
                  </p>
                </div>

                {/* Real-time Search Box */}
                <div className="sf-timestamps-search-box">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <input
                    type="text"
                    placeholder={`Search ${timestamps.length} topics or times...`}
                    value={timestampSearch}
                    onChange={(e) => setTimestampSearch(e.target.value)}
                    className="sf-timestamps-search-input"
                  />
                  {timestampSearch && (
                    <button
                      type="button"
                      className="sf-search-clear-btn"
                      onClick={() => setTimestampSearch("")}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Topic Range Filter Chips */}
              <div className="sf-topic-filter-chips" role="tablist">
                {topicCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.id}
                    className={`sf-category-chip-btn ${
                      selectedCategory === cat.id ? "active" : ""
                    }`}
                    onClick={() => setSelectedCategory(cat.id)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Timestamps Scrollable List */}
              <div className="sf-timestamps-list-container">
                {filteredTimestamps.length > 0 ? (
                  filteredTimestamps.map((item) => {
                    const isNowPlaying = activeStartSecond === item.seconds;

                    return (
                      <div
                        key={item.id}
                        className={`sf-timestamp-row ${isNowPlaying ? "now-playing" : ""}`}
                        onClick={() => handleJumpToTimestamp(item.seconds)}
                        title={`Jump to ${item.title} at ${item.time}`}
                      >
                        <div className="sf-timestamp-row-left">
                          <span className="sf-timestamp-id">#{item.id}</span>
                          <span className="sf-timestamp-time-badge">[{item.time}]</span>
                          <span className="sf-timestamp-title">{item.title}</span>
                        </div>

                        <div className="sf-timestamp-row-right">
                          {isNowPlaying ? (
                            <span className="sf-now-playing-badge">
                              <span className="sf-pulse-dot"></span>
                              ▶ Now Playing
                            </span>
                          ) : (
                            <span className="sf-play-hint">Play Chapter</span>
                          )}

                          <a
                            href={item.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="sf-timestamp-ext-link"
                            onClick={(e) => e.stopPropagation()}
                            title="Open this chapter directly on YouTube"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                              <polyline points="15 3 21 3 21 9"></polyline>
                              <line x1="10" y1="14" x2="21" y2="3"></line>
                            </svg>
                          </a>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="sf-no-timestamps-found">
                    No chapters match your search <strong>"{timestampSearch}"</strong>.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3 Personalized Video Option Cards */}
          <div className="sf-video-options-section">
            <div className="sf-video-options-header">
              <h3 className="sf-video-options-title">
                Curated Video Options (3 Tracks)
              </h3>
              <p className="sf-video-options-subtitle">
                Choose the learning style that fits your goals. Switch videos at any time without losing syllabus checklist progress.
              </p>
            </div>

            <div className="sf-video-options-grid">
              {videoOptions.map((opt) => {
                const isSelected = activeVideo?.id === opt.id;

                return (
                  <div
                    key={opt.id}
                    className={`sf-video-option-card ${isSelected ? "selected" : ""}`}
                  >
                    <div className="sf-option-card-top">
                      <span className="sf-option-badge">{opt.badge}</span>
                      <span className="sf-option-difficulty">{opt.difficulty}</span>
                    </div>

                    <h4 className="sf-option-title">{opt.title}</h4>
                    <p className="sf-option-desc">{opt.description}</p>

                    <div className="sf-option-details-list">
                      <div className="sf-option-detail-row">
                        <span>Instructor:</span>
                        <strong>{opt.instructor}</strong>
                      </div>
                      <div className="sf-option-detail-row">
                        <span>Channel:</span>
                        <strong>{opt.channel}</strong>
                      </div>
                      <div className="sf-option-detail-row">
                        <span>Duration:</span>
                        <strong>{opt.duration}</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`sf-btn-select-option ${isSelected ? "btn-watching" : ""}`}
                      onClick={() => handleSelectVideoOption(opt.id)}
                    >
                      {isSelected ? (
                        <>
                          <span className="sf-pulse-dot"></span>
                          <span>▶ Watching Now</span>
                        </>
                      ) : (
                        <span>Switch to this Video →</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Full Course Syllabus Checklist */}
        <SyllabusChecklist key={course.id} courseId={course.id} />
      </div>

      {/* In-Course Gemini AI Quiz Practice */}
      <div className="sf-course-quiz-wrap">
        <Suspense fallback={<p>Loading AI quiz generator…</p>}>
          <AIQuizGenerator
            key={`quiz-${course.id}`}
            defaultTopic={course.title}
            topicSuggestions={courseQuizSuggestions}
          />
        </Suspense>
      </div>
    </div>
  );
}