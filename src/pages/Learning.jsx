import { lazy, Suspense, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ContinueLearningCard from "../components/ContinueLearningCard";
import CourseCard from "../components/CourseCard";
import { COURSES, ALL_CATEGORIES } from "../data/coursesData";
import {
  loadProgress,
  getContinueLearningData,
  getActualCourseProgress,
  getCourseSyllabusProgress,
  getEnrolledCourseIds
} from "../utils/progressStorage";
import "../components/AIQuizGenerator.css";
import "../styles/learning.css";

const StudyTools = lazy(() => import("../components/StudyTools"));
const StudyCalendar = lazy(() => import("../components/StudyCalendar"));
const ScientificCalculator = lazy(() => import("../components/ScientificCalculator"));
const AIQuizGenerator = lazy(() => import("../components/AIQuizGenerator"));

const LEARNING_ANCHORS = [
  { href: "#my-courses", label: "My Courses" },
  { href: "#focus-timer", label: "Focus Timer" },
  { href: "#checklist", label: "Checklist" },
  { href: "#notepad", label: "Notepad" },
  { href: "#study-calendar", label: "Calendar & Reminders" },
  { href: "#calculator", label: "Calculator" },
  { href: "#ai-quiz", label: "AI Quiz" }
];

export default function Learning() {
  const [progressState, setProgressState] = useState(loadProgress());
  const [enrolledIds, setEnrolledIds] = useState(() => getEnrolledCourseIds());
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Reload progress & enrollments on mount or whenever the window gains focus
  useEffect(() => {
    const handleFocus = () => {
      setProgressState(loadProgress());
      setEnrolledIds(getEnrolledCourseIds());
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  const continueData = getContinueLearningData(progressState);
  const enrolledSet = new Set(enrolledIds);
  const enrolledCourses = COURSES.filter((course) => enrolledSet.has(course.id));

  // Filter enrolled courses by category
  const filteredCourses =
    selectedCategory === "All"
      ? enrolledCourses
      : enrolledCourses.filter((course) => course.category === selectedCategory);

  // Calculate total topics completed across all courses from syllabus progress
  const totalMasteredTopics = COURSES.reduce((acc, course) => {
    const sp = getCourseSyllabusProgress(course.id);
    return acc + sp.completed;
  }, 0);

  return (
    <div className="studyflix-page">
      <Navbar />

      <main className="sf-content">
        {/* Page Header */}
        <header className="sf-page-header">
          <div className="sf-page-badge">
            <span className="sf-pulse-dot"></span>
            StudyFlix Learning Hub
          </div>
          <h1 className="sf-page-title">Continue your learning</h1>
          <p className="sf-page-subtitle">
            Pick up right where you left off. Choose your preferred learning style from 3 curated video tracks,
            jump through interactive timestamps, and track topic completion with your syllabus checklist.
          </p>

          <div className="sf-stats-bar">
            <div className="sf-stat-item">
              <span>📚 Available Courses:</span>
              <span className="sf-stat-number">{COURSES.length}</span>
            </div>
            <div className="sf-stat-item">
              <span>✅ Topics Completed:</span>
              <span className="sf-stat-number">{totalMasteredTopics}</span>
            </div>
          </div>

          {/* Quick Jump Anchors */}
          <nav className="sf-anchor-bar" aria-label="Learning sections">
            {LEARNING_ANCHORS.map((item) => (
              <a key={item.href} href={item.href} className="sf-anchor-pill">
                {item.label}
              </a>
            ))}
          </nav>
        </header>

        {/* Continue Learning Hero Section */}
        <ContinueLearningCard continueData={continueData} />

        {/* Enrolled Courses Section */}
        <section id="my-courses" aria-label="My Enrolled Courses">
          <div className="sf-section-header-wrap">
            <h2 className="sf-section-title">My Courses</h2>

            {/* Category Filter Pills */}
            <div className="sf-filter-pills" role="tablist">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  className={`sf-pill ${selectedCategory === cat ? "active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredCourses.length > 0 ? (
            <div className="sf-courses-grid">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  progressPercent={getActualCourseProgress(course.id)}
                />
              ))}
            </div>
          ) : (
            <div className="sf-enrolled-empty">
              <p>
                {enrolledCourses.length === 0
                  ? "You haven't enrolled in any courses yet."
                  : `No enrolled courses in ${selectedCategory}.`}{" "}
                <Link to="/course" style={{ color: "var(--accent)", fontWeight: 600 }}>
                  Browse courses to enroll →
                </Link>
              </p>
            </div>
          )}
        </section>

        <Suspense fallback={<p>Loading workspace…</p>}>
          <div className="sf-learning-flow">
            <StudyTools />
            <div className="sf-flow-right">
              <StudyCalendar />
            </div>
            <div className="sf-flow-left">
              <ScientificCalculator />
            </div>
            <div id="ai-quiz" className="sf-flow-center" style={{ marginTop: "64px", scrollMarginTop: "90px" }}>
              <AIQuizGenerator />
            </div>
          </div>
        </Suspense>
      </main>
    </div>
  );
}