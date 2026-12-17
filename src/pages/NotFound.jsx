import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import "../styles/learning.css";
import "../styles/not-found.css";

function NotFound() {
  return (
    <div className="studyflix-page not-found-page">
      <Navbar />
      <main className="not-found-content" aria-labelledby="not-found-title">
        <p className="not-found-kicker">StudyFlix / Page not found</p>
        <p className="not-found-code" aria-hidden="true">404</p>
        <h1 id="not-found-title">This page isn&apos;t in the syllabus.</h1>
        <p>
          The address may be out of date, or the page may have moved. Choose a
          place to continue.
        </p>
        <div className="not-found-actions">
          <Link className="not-found-primary" to="/dashboard">Back to Dashboard</Link>
          <Link className="not-found-secondary" to="/learning">Explore Learning</Link>
        </div>
      </main>
    </div>
  );
}

export default NotFound;
