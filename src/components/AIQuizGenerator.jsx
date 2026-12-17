import { useState } from "react";

const SUBJECT_SUGGESTIONS = [
  "Java",
  "Data Structures and Algorithms",
  "DBMS",
  "Python",
  "React",
  "Operating Systems",
  "Computer Networks"
];

const getInitialState = (defaultTopic = "") => ({
  topic: defaultTopic,
  difficulty: "beginner",
  questionCount: 5
});

function isValidQuiz(data) {
  return (
    data &&
    typeof data.title === "string" &&
    Array.isArray(data.questions) &&
    data.questions.length > 0 &&
    data.questions.every(
      (question) =>
        typeof question.question === "string" &&
        Array.isArray(question.options) &&
        question.options.length === 4 &&
        Number.isInteger(question.correctAnswerIndex) &&
        question.correctAnswerIndex >= 0 &&
        question.correctAnswerIndex < 4 &&
        typeof question.explanation === "string"
    )
  );
}

export default function AIQuizGenerator({
  defaultTopic = "",
  topicSuggestions = SUBJECT_SUGGESTIONS
} = {}) {
  const [form, setForm] = useState(() => getInitialState(defaultTopic));
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "questionCount" ? Number(value) : value
    }));
  };

  const generateQuiz = async (event) => {
    event.preventDefault();

    const topic = form.topic.trim();

    if (!topic) {
      setError("Please enter a topic to generate your quiz.");
      return;
    }

    setLoading(true);
    setError("");
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);

    try {
      const response = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          topic,
          difficulty: form.difficulty,
          questionCount: form.questionCount
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate quiz. Please try again.");
      }

      if (!isValidQuiz(data)) {
        throw new Error("The generated quiz has an invalid format. Please try again.");
      }

      setQuiz(data);
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionIndex, optionIndex) => {
    if (submitted) return;

    setAnswers((previous) => ({
      ...previous,
      [questionIndex]: optionIndex
    }));
  };

  const handleSubmit = () => {
    if (!quiz) return;

    if (Object.keys(answers).length !== quiz.questions.length) {
      setError("Please answer all questions before submitting.");
      return;
    }

    setError("");
    setSubmitted(true);
  };

  const score = quiz
    ? quiz.questions.reduce(
        (total, question, index) =>
          total + (answers[index] === question.correctAnswerIndex ? 1 : 0),
        0
      )
    : 0;

  const resetQuiz = () => {
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);
    setError("");
  };

  return (
    <section className="sf-quiz-section" aria-labelledby="sf-quiz-title">
      <div className="sf-quiz-header">
        <span className="sf-quiz-eyebrow">AI POWERED PRACTICE</span>
        <h2 id="sf-quiz-title">Test what you know.</h2>
        <p>
          Generate a personalized quiz from your college subjects and
          challenge your understanding.
        </p>
      </div>

      {!quiz && (
        <form className="sf-quiz-form" onSubmit={generateQuiz}>
          <div className="sf-quiz-field">
            <label htmlFor="quiz-topic">What do you want to practise?</label>
            <input
              id="quiz-topic"
              name="topic"
              type="text"
              value={form.topic}
              onChange={handleChange}
              placeholder="e.g. Java Collections, Binary Trees..."
              maxLength={300}
              required
            />

            <div className="sf-quiz-suggestions">
              {topicSuggestions.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  aria-pressed={form.topic === subject}
                  onClick={() =>
                    setForm((previous) => ({ ...previous, topic: subject }))
                  }
                >
                  {subject}
                </button>
              ))}
            </div>
          </div>

          <div className="sf-quiz-controls">
            <div className="sf-quiz-field">
              <label htmlFor="quiz-difficulty">Difficulty</label>
              <select
                id="quiz-difficulty"
                name="difficulty"
                value={form.difficulty}
                onChange={handleChange}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="sf-quiz-field">
              <label htmlFor="quiz-count">Number of questions</label>
              <select
                id="quiz-count"
                name="questionCount"
                value={form.questionCount}
                onChange={handleChange}
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="sf-quiz-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="sf-quiz-generate-btn"
            type="submit"
            disabled={loading}
          >
            {loading ? "Generating your quiz..." : "Generate My Quiz →"}
          </button>
        </form>
      )}

      {loading && (
        <p className="sf-quiz-loading" role="status">
          AI is preparing your questions. This may take a few seconds...
        </p>
      )}

      {quiz && (
        <div className="sf-quiz-content">
          <div className="sf-quiz-result-header">
            <div>
              <span className="sf-quiz-eyebrow">YOUR PRACTICE SET</span>
              <h3>{quiz.title}</h3>
              <p>
                {quiz.questions.length} questions · {form.difficulty}
              </p>
            </div>

            <button
              type="button"
              className="sf-quiz-reset-btn"
              onClick={resetQuiz}
            >
              New Quiz
            </button>
          </div>

          {submitted && (
            <div className="sf-quiz-score" role="status" aria-live="polite">
              <span>Your Score</span>
              <strong>
                {score} / {quiz.questions.length}
              </strong>
              <p>
                {score === quiz.questions.length
                  ? "Perfect score! Excellent work."
                  : score >= quiz.questions.length / 2
                    ? "Good effort! Keep practising."
                    : "Keep learning. You'll improve with practice!"}
              </p>
            </div>
          )}

          <div className="sf-quiz-questions">
            {quiz.questions.map((question, questionIndex) => {
              const isCorrect =
                answers[questionIndex] === question.correctAnswerIndex;

              return (
                <article
                  className="sf-quiz-question"
                  key={questionIndex}
                >
                  <h4>
                    <span>Q{questionIndex + 1}.</span> {question.question}
                  </h4>

                  <div className="sf-quiz-options">
                    {question.options.map((option, optionIndex) => {
                      const selected = answers[questionIndex] === optionIndex;
                      const correct =
                        question.correctAnswerIndex === optionIndex;

                      let optionClass = "";

                      if (submitted && correct) optionClass = "correct";
                      else if (submitted && selected && !correct) {
                        optionClass = "incorrect";
                      } else if (selected) {
                        optionClass = "selected";
                      }

                      return (
                        <label
                          key={optionIndex}
                          className={`sf-quiz-option ${optionClass}`}
                        >
                          <input
                            type="radio"
                            name={`question-${questionIndex}`}
                            checked={selected}
                            onChange={() =>
                              handleAnswer(questionIndex, optionIndex)
                            }
                            disabled={submitted}
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div
                      className={`sf-quiz-explanation ${
                        isCorrect ? "is-correct" : "is-incorrect"
                      }`}
                    >
                      <strong>
                        {isCorrect ? "Correct!" : "Correct answer:"}
                      </strong>
                      <p>
                        {question.options[question.correctAnswerIndex]}
                      </p>
                      <p>{question.explanation}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {!submitted && (
            <>
              {error && (
                <p className="sf-quiz-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="button"
                className="sf-quiz-generate-btn"
                onClick={handleSubmit}
              >
                Submit Answers →
              </button>
            </>
          )}

          {submitted && (
            <button
              type="button"
              className="sf-quiz-generate-btn"
              onClick={resetQuiz}
            >
              Practise Another Topic →
            </button>
          )}
        </div>
      )}
    </section>
  );
}