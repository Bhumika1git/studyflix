import "./HowItWorks.css";

function HowItWorks() {
  return (
    <section className="how-it-works" id="how-it-works">
      <div className="how-it-works-heading">
        <span className="how-it-works-label">
          HOW STUDYFLIX WORKS
        </span>

        <h2>
          Less switching.
          <br />
          More learning.
        </h2>

        <p>
          StudyFlix brings your lectures, notes, resources, and study tools into
          one unified workspace — so nothing breaks your flow.
        </p>
      </div>

      <div className="how-it-works-process">
        <article className="how-it-works-step">
          <span className="how-it-works-number">01</span>

          <div>
            <h3>FOCUS</h3>
            <p>
              Watch videos, write topic notes, and keep your PDFs in one place.
              No tab chaos. No distractions.
            </p>
          </div>
        </article>

        <article className="how-it-works-step">
          <span className="how-it-works-number">02</span>

          <div>
            <h3>LEARN</h3>
            <p>
              Stay in flow with built-in timers, checklists, and quizzes
              designed around your courses.
            </p>
          </div>
        </article>

        <article className="how-it-works-step">
          <span className="how-it-works-number">03</span>

          <div>
            <h3>CONNECT</h3>
            <p>
              Find students working toward similar goals
              and learn alongside them.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}

export default HowItWorks;