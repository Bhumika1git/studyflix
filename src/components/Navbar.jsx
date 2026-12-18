import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useTheme from "../context/useTheme";
import StudyFlixLogo from "./StudyFlixLogo";
import "../styles/learning.css";

function getStudentDisplayName() {
  try {
    const raw = localStorage.getItem("studyflix_user");
    if (!raw) return "Student";
    const user = JSON.parse(raw);
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
    return user.displayName || fullName || user.email?.split("@")[0] || "Student";
  } catch {
    return "Student";
  }
}

const LEARNING_SUBLINKS = [
  { label: "My Courses", hash: "#my-courses" },
  { label: "Focus Timer", hash: "#focus-timer" },
  { label: "Checklist", hash: "#checklist" },
  { label: "Notepad", hash: "#notepad" },
  { label: "Study Calendar", hash: "#study-calendar" },
  { label: "Calculator", hash: "#calculator" },
  { label: "AI Quiz", hash: "#ai-quiz" }
];

export default function Navbar({ enableMobileSidebar = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLearningOpen, setIsLearningOpen] = useState(false);
  const studentName = getStudentDisplayName();
  const studentInitial = studentName.charAt(0).toUpperCase() || "S";

  const navLinks = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Learning", path: "/learning", hasDropdown: true },
    { name: "Course", path: "/course" },
    { name: "TeamMatch", path: "/teammatch" },
    { name: "Resources", path: "/resources" }
  ];

  const isLinkActive = (path) =>
    location.pathname === path ||
    (path === "/course" && location.pathname.startsWith("/course")) ||
    (path === "/resources" && location.pathname === "/progress");

  const handleSignOut = () => {
    try {
      localStorage.removeItem("authToken");
      localStorage.removeItem("studyflix_user");
      localStorage.removeItem("studyflix_user_profile");
    } catch {
      /* ignore */
    }
    setIsProfileOpen(false);
    setIsSidebarOpen(false);
    navigate("/login");
  };

  return (
    <>
      <header className="sf-navbar">
        <div className="sf-navbar-left">
          {enableMobileSidebar && (
            <button
              type="button"
              className="sf-sidebar-toggle"
              aria-label="Open navigation sidebar"
              aria-expanded={isSidebarOpen}
              onClick={() => setIsSidebarOpen((prev) => !prev)}
            >
              <span aria-hidden="true">☰</span>
            </button>
          )}
          <StudyFlixLogo className="sf-brand" />
        </div>

        <nav aria-label="Main Navigation">
          <ul className="sf-nav-links">
            {navLinks.map((link) => {
              const isActive = isLinkActive(link.path);

              if (link.hasDropdown) {
                return (
                  <li
                    key={link.path}
                    className="sf-nav-dropdown-wrap"
                    onMouseEnter={() => setIsLearningOpen(true)}
                    onMouseLeave={() => setIsLearningOpen(false)}
                  >
                    <Link
                      to={link.path}
                      className={`sf-nav-link ${isActive ? "active" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                      aria-haspopup="menu"
                      aria-expanded={isLearningOpen}
                    >
                      {link.name} ▾
                    </Link>

                    <div
                      className={`sf-nav-dropdown ${isLearningOpen ? "open" : ""}`}
                      role="menu"
                    >
                      {LEARNING_SUBLINKS.map((sub) => (
                        <Link
                          key={sub.hash}
                          to={`/learning${sub.hash}`}
                          className="sf-dropdown-item"
                          role="menuitem"
                          onClick={() => setIsLearningOpen(false)}
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </li>
                );
              }

              return (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className={`sf-nav-link ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sf-nav-profile-group">
          <button
            type="button"
            className={`sf-theme-circle-btn ${theme}`}
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "paper" ? "screen" : "paper"} mode`}
            title={`Switch to ${theme === "paper" ? "Screen" : "Paper"} mode`}
          >
            <span aria-hidden="true">{theme === "paper" ? "📄" : "🖥️"}</span>
          </button>

          <div
            className="sf-profile-dropdown-wrap"
            onMouseEnter={() => setIsProfileOpen(true)}
            onMouseLeave={() => setIsProfileOpen(false)}
          >
            <button
              type="button"
              className="sf-nav-profile-pill"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isProfileOpen}
              title="Student Profile"
            >
              <span className="sf-nav-profile-avatar" aria-hidden="true">
                {studentInitial}
              </span>
              <span className="sf-nav-profile-name">{studentName}</span>
              <span className="sf-profile-caret" aria-hidden="true">▾</span>
            </button>

            <div
              className={`sf-profile-dropdown ${isProfileOpen ? "open" : ""}`}
              role="menu"
            >
              <Link
                to="/settings?tab=Profile"
                className="sf-dropdown-item"
                role="menuitem"
                onClick={() => setIsProfileOpen(false)}
              >
                Profile
              </Link>
              <Link
                to="/settings"
                className="sf-dropdown-item"
                role="menuitem"
                onClick={() => setIsProfileOpen(false)}
              >
                Settings
              </Link>
              <button
                type="button"
                className="sf-dropdown-item sf-dropdown-danger"
                role="menuitem"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      {enableMobileSidebar && isSidebarOpen && (
        <>
          <div
            className="sf-sidebar-backdrop"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="sf-mobile-sidebar"
            aria-label="Mobile Navigation Sidebar"
          >
            <div className="sf-mobile-sidebar-header">
              <StudyFlixLogo className="sf-brand" />
              <button
                type="button"
                className="sf-sidebar-close"
                aria-label="Close navigation sidebar"
                onClick={() => setIsSidebarOpen(false)}
              >
                ×
              </button>
            </div>
            <ul className="sf-mobile-sidebar-links">
              {navLinks.map((link) => {
                const isActive = isLinkActive(link.path);

                return (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className={`sf-mobile-sidebar-link ${isActive ? "active" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setIsSidebarOpen(false)}
                    >
                      {link.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </aside>
        </>
      )}
    </>
  );
}