import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import StudyFlixLogo from "./StudyFlixLogo";
import "../styles/learning.css";

export default function Navbar({ enableMobileSidebar = true }) {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const navLinks = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Learning", path: "/learning" },
    { name: "Course", path: "/course" },
    { name: "TeamMatch", path: "/teammatch" },
    { name: "Progress", path: "/progress" },
    { name: "Settings", path: "/settings" }
  ];

  const isLinkActive = (path) =>
    location.pathname === path ||
    (path === "/course" && location.pathname.startsWith("/course"));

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

        <ThemeToggle />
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