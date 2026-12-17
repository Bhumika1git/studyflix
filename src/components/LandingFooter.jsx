import "./LandingFooter.css";
import "./StudyFlixLogo.css";

function LandingFooter() {
  return (
    <footer className="landing-footer">
      <a
        href="#top"
        className="studyflix-logo landing-footer-brand"
        aria-label="Back to top"
      >
        <span>Study</span>
        <span className="studyflix-logo-flix">Flix</span>
      </a>
    </footer>
  );
}

export default LandingFooter;
