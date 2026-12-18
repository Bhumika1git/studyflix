import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import useDeviceViewport from "./context/useDeviceViewport";

const Landing = lazy(() => import("./pages/Landing"));
const AuthFlow = lazy(() => import("./pages/AuthFlow"));
const Settings = lazy(() => import("./pages/Settings"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Course = lazy(() => import("./pages/Course"));
const Learning = lazy(() => import("./pages/Learning"));
const Progress = lazy(() => import("./pages/Progress"));
const TeamMatch = lazy(() => import("./pages/TeamMatch"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));
const NotesViewer = lazy(() => import("./pages/NotesViewer"));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        color: "var(--text)",
        fontFamily: "var(--font-body)"
      }}
    >
      <span
        style={{
          padding: "0.65rem 1rem",
          borderLeft: "3px solid var(--accent)",
          background: "var(--surface)",
          borderRadius: "0.25rem"
        }}
      >
        Loading page…
      </span>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, search, hash]);

  return null;
}

function App() {
  useDeviceViewport();

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<AuthFlow />} />
          <Route path="/signup" element={<AuthFlow />} />
          <Route path="/auth" element={<AuthFlow />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/course" element={<Course />} />
          <Route path="/course/:courseId" element={<Course />} />
          <Route path="/learning" element={<Learning />} />
          <Route path="/notes" element={<NotesViewer />} />
          <Route path="/resources" element={<Progress />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/teammatch" element={<TeamMatch />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;