import "./AttentionDrift.css";
function AttentionDrift() {
  return (
    <section
      className="attention-drift"
      id="problem"
      aria-labelledby="attention-drift-title"
    >
      <div className="attention-drift-heading">
        <span className="attention-drift-label">THE PROBLEM</span>

        <h2 id="attention-drift-title">
          Studying shouldn't take ten open tabs.
        </h2>

        <p>
          Watch a video in one tab, jot notes in another, download a PDF,
          switch tabs again — your flow breaks before you even start.
        </p>
      </div>

      <div className="attention-drift-timeline">
        <div className="attention-drift-item">
          <span>09:10</span>
          <strong>Watches a video. Opens a notes app.</strong>
        </div>

        <div className="attention-drift-item">
          <span>09:18</span>
          <strong>Downloads a PDF. Switches four tabs.</strong>
        </div>

        <div className="attention-drift-item">
          <span>09:35</span>
          <strong>Where did I save those notes?</strong>
        </div>
      </div>

      <div className="attention-drift-result">
        <span>FLOW BROKEN</span>
        <strong>12 tabs</strong>
      </div>
    </section>
  );
}

export default AttentionDrift;