import { Link } from "react-router-dom";

export default function CourseCard({
  course,
  progressPercent = 0,
  onEnroll,
  onUnenroll
}) {
  const isCompleted = progressPercent === 100;
  const buttonLabel =
    progressPercent > 0
      ? isCompleted
        ? "Review Course"
        : "Continue Course"
      : "Start Course";

  const tracksCount = course.videoOptions?.length || 3;
  const modulesCount = course.modules?.length || 6;

  return (
    <div className="sf-course-card">
      <div className="sf-course-header">
        <div
          className="sf-course-icon-badge"
          style={{
            borderColor: course.badgeColor
              ? `${course.badgeColor}40`
              : undefined
          }}
        >
          <span>{course.icon || "📚"}</span>
        </div>
        <span className="sf-category-chip">{course.category}</span>
      </div>

      <h3 className="sf-course-card-title">{course.title}</h3>
      <p className="sf-course-tagline">{course.tagline}</p>

      <div className="sf-course-meta-row">
        <span>{tracksCount} Curated Tracks</span>
        <span className="sf-course-meta-dot"></span>
        <span>{course.totalDuration}</span>
        <span className="sf-course-meta-dot"></span>
        <span>{course.level}</span>
      </div>

      <div className="sf-course-card-progress">
        <div className="sf-progress-header">
          <span>{modulesCount} Syllabus Modules</span>
          <span className="sf-progress-percent">{progressPercent}%</span>
        </div>

        <div className="sf-progress-track">
          <div
            className="sf-progress-fill"
            style={{
              width: `${progressPercent}%`,
              background: isCompleted
                ? "linear-gradient(90deg, #10b981, #059669)"
                : undefined
            }}
          ></div>
        </div>
      </div>

      <div className="sf-course-footer">
        <div className="sf-course-upnext">
          {isCompleted ? (
            <span style={{ color: "var(--sf-success)", fontWeight: 600 }}>
              🎉 Course Completed!
            </span>
          ) : progressPercent > 0 ? (
            <span>
              In Progress • <strong>{course.videoOptions?.[0]?.label || "Best Overall"}</strong>
            </span>
          ) : (
            <span>Ready to begin</span>
          )}
        </div>

        <div className="sf-course-card-actions">
          {onUnenroll && (
            <button
              type="button"
              className="sf-btn-unenroll"
              onClick={() => onUnenroll(course.id)}
            >
              Unenroll
            </button>
          )}

          {onEnroll ? (
            <button
              type="button"
              className="sf-btn-view-course sf-btn-enroll"
              onClick={() => onEnroll(course.id)}
            >
              <span>Enroll Now</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          ) : (
            <Link
              to={`/course/${course.id}`}
              className="sf-btn-view-course"
            >
              <span>{buttonLabel}</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}