import { Link } from "react-router-dom";
import "./StudyFlixLogo.css";

function isUserAuthenticated() {
  try {
    return Boolean(
      localStorage.getItem("authToken") ||
        localStorage.getItem("studyflix_user")
    );
  } catch {
    return false;
  }
}

function StudyFlixLogo({ className = "" }) {
  const isAuthenticated = isUserAuthenticated();

  return (
    <Link
      to={isAuthenticated ? "/dashboard" : "/"}
      className={`studyflix-logo ${className}`.trim()}
      aria-label={isAuthenticated ? "StudyFlix dashboard" : "StudyFlix home"}
    >
      <span>Study</span>
      <span className="studyflix-logo-flix">Flix</span>
    </Link>
  );
}

export default StudyFlixLogo;
