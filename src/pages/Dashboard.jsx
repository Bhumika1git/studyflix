import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { COURSES } from "../data/coursesData";
import {
  getCourseProgressPercentage,
  getCourseSyllabusProgress,
  loadProgress
} from "../utils/progressStorage";
import "../styles/learning.css";
import "../styles/dashboard.css";

const modules = [
  {
    number: "01",
    label: "Learning",
    description: "Explore courses, curated video tracks, and chapter timestamps.",
    path: "/learning"
  },
  {
    number: "02",
    label: "Progress",
    description: "Review your learning trail and completed work.",
    path: "/progress"
  },
  {
    number: "03",
    label: "TeamMatch",
    description: "Find peers to study and collaborate with.",
    path: "/teammatch"
  },
  {
    number: "04",
    label: "Settings",
    description: "Manage your profile and account preferences.",
    path: "/settings"
  }
];

function Dashboard() {
  const progressState = loadProgress();
  const courseProgress = COURSES.map((course) => {
    const savedProgress = progressState.courses?.[course.id] || {};
    const completedIds = new Set(
      Array.isArray(savedProgress.completedEpisodes)
        ? savedProgress.completedEpisodes
        : []
    );
    const courseModules = course.modules || course.episodes || [];
    const completedModules = courseModules.filter((module) =>
      completedIds.has(module.id)
    ).length;
    const syllabusProgress = getCourseSyllabusProgress(course.id);
    const moduleProgress = getCourseProgressPercentage(
      course,
      Array.from(completedIds)
    );
    const savedPercent = Number.isFinite(savedProgress.progressPercent)
      ? savedProgress.progressPercent
      : 0;
    const progressPercent =
      syllabusProgress.completed > 0
        ? syllabusProgress.percent
        : Math.max(savedPercent, moduleProgress);

    return {
      course,
      completedModules,
      totalModules: courseModules.length,
      completedTopics: syllabusProgress.completed,
      totalTopics: syllabusProgress.total,
      progressPercent
    };
  });
  const continuingCourses = courseProgress
    .filter((item) => item.progressPercent > 0)
    .sort((first, second) => {
      const firstIsActive =
        first.course.id === progressState.lastActiveCourseId;
      const secondIsActive =
        second.course.id === progressState.lastActiveCourseId;

      return (
        Number(secondIsActive) - Number(firstIsActive) ||
        second.progressPercent - first.progressPercent
      );
    });
  const activeCourse = continuingCourses[0] || null;
  const activeCourseCount = continuingCourses.length;
  const completedModules = courseProgress.reduce(
    (total, item) => total + item.completedModules,
    0
  );
  const totalModules = courseProgress.reduce(
    (total, item) => total + item.totalModules,
    0
  );
  const checkedTopics = courseProgress.reduce(
    (total, item) => total + item.completedTopics,
    0
  );
  const overallProgress = continuingCourses.length
    ? Math.round(
        continuingCourses.reduce(
          (total, item) => total + item.progressPercent,
          0
        ) / continuingCourses.length
      )
    : 0;

  return (
    <div className="studyflix-page dashboard-page">
      <Navbar enableMobileSidebar />

      <main className="dashboard-content">
        <section className="dashboard-hero" aria-labelledby="dashboard-title">
          <div className="dashboard-hero-copy">
            <p className="dashboard-kicker">StudyFlix / Student workspace</p>
            <h1 id="dashboard-title">A little progress adds up.</h1>
            <p className="dashboard-hero-description">
              Pick up a course, revisit a chapter, or find your next study
              session. Your learning space is ready when you are.
            </p>
            <Link
              className="dashboard-primary-action"
              to={activeCourse ? `/course/${activeCourse.course.id}` : "/learning"}
            >
              {activeCourse ? "Continue learning" : "Explore courses"}
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <aside className="dashboard-focus-card" aria-label="Current learning focus">
            <p className="dashboard-focus-label">Current focus</p>
            {activeCourse ? (
              <>
                <h2>{activeCourse.course.title}</h2>
                <p>{activeCourse.course.category} · {activeCourse.progressPercent}% tracked</p>
                <div
                  className="dashboard-focus-progress"
                  role="progressbar"
                  aria-label={`${activeCourse.course.title} progress`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={activeCourse.progressPercent}
                >
                  <span style={{ width: `${activeCourse.progressPercent}%` }} />
                </div>
              </>
            ) : (
              <>
                <h2>Choose your first course</h2>
                <p>Your course progress will appear here as you learn.</p>
              </>
            )}
          </aside>
        </section>

        <section className="dashboard-snapshot" aria-labelledby="snapshot-title">
          <div className="dashboard-section-heading">
            <p className="dashboard-kicker">Learning snapshot</p>
            <h2 id="snapshot-title">Your work, at a glance</h2>
          </div>

          <div className="dashboard-snapshot-grid">
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">Courses underway</span>
              <strong>{activeCourseCount}</strong>
              <span className="dashboard-metric-note">with recorded progress</span>
            </article>
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">Modules completed</span>
              <strong>{completedModules}</strong>
              <span className="dashboard-metric-note">
                across {COURSES.length} courses
              </span>
            </article>
            <article className="dashboard-metric">
              <span className="dashboard-metric-label">Syllabus topics checked</span>
              <strong>{checkedTopics}</strong>
              <span className="dashboard-metric-note">saved in your checklists</span>
            </article>
          </div>

          <div className="dashboard-progress-overview">
            <div className="dashboard-progress-overview-copy">
              <div>
                <p className="dashboard-kicker">Progress overview</p>
                <h3>Average tracked progress</h3>
              </div>
              <strong>{overallProgress}%</strong>
            </div>
            <div
              className="dashboard-overall-progress"
              role="progressbar"
              aria-label="Average tracked progress across courses"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={overallProgress}
            >
              <span style={{ width: `${overallProgress}%` }} />
            </div>
            <p>
              {completedModules} of {totalModules} course modules completed
              {checkedTopics > 0 ? ` · ${checkedTopics} syllabus topics checked` : ""}
            </p>
          </div>
        </section>

        <section className="dashboard-continuing" aria-labelledby="continue-title">
          <div className="dashboard-section-heading dashboard-section-heading-row">
            <div>
              <p className="dashboard-kicker">Your learning trail</p>
              <h2 id="continue-title">Continue learning</h2>
            </div>
            <Link className="dashboard-text-link" to="/learning">
              Browse all courses <span aria-hidden="true">→</span>
            </Link>
          </div>

          {continuingCourses.length > 0 ? (
            <div className="dashboard-continue-grid">
              {continuingCourses.map((item) => {
                const isActive =
                  item.course.id === progressState.lastActiveCourseId;

                return (
                  <Link
                    className="dashboard-continue-card"
                    key={item.course.id}
                    to={`/course/${item.course.id}`}
                  >
                    <div className="dashboard-continue-card-top">
                      <span>{item.course.category}</span>
                      {isActive && <span className="dashboard-active-tag">Current</span>}
                    </div>
                    <h3>{item.course.title}</h3>
                    <p>{item.course.tagline}</p>
                    <div className="dashboard-course-progress-copy">
                      <span>
                        {item.completedModules}/{item.totalModules} modules ·{" "}
                        {item.completedTopics}/{item.totalTopics} topics checked
                      </span>
                      <strong>{item.progressPercent}% tracked</strong>
                    </div>
                    <div
                      className="dashboard-course-progress"
                      role="progressbar"
                      aria-label={`${item.course.title} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progressPercent}
                    >
                      <span style={{ width: `${item.progressPercent}%` }} />
                    </div>
                    <span className="dashboard-card-action">
                      {item.progressPercent === 100 ? "Review course" : "Resume course"}
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty-state">
              <p className="dashboard-empty-kicker">A fresh start</p>
              <h3>Your learning trail begins with one course.</h3>
              <p>
                Choose a subject to start learning. Progress you record will
                show up here.
              </p>
              <Link className="dashboard-text-link" to="/learning">
                Find a course <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </section>

        <section className="dashboard-workspace" aria-labelledby="workspace-title">
          <div className="dashboard-section-heading">
            <p className="dashboard-kicker">Your workspace</p>
            <h2 id="workspace-title">Everything you need to keep moving</h2>
          </div>

          <div className="dashboard-module-grid">
            {modules.map((module) => (
              <Link
                className="dashboard-module-card"
                key={module.path}
                to={module.path}
              >
                <div className="dashboard-module-card-top">
                  <span className="dashboard-module-number">{module.number}</span>
                  <span className="dashboard-module-arrow" aria-hidden="true">
                    ↗
                  </span>
                </div>
                <h3>{module.label}</h3>
                <p>{module.description}</p>
                <span className="dashboard-module-link">
                  Open module <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
