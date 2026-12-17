import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import AIQuizGenerator from "../components/AIQuizGenerator";

const quizResponse = {
  title: "Java Collections Quiz",
  questions: [
    {
      question: "Which collection does not allow duplicate elements?",
      options: ["ArrayList", "Set", "LinkedList", "Vector"],
      correctAnswerIndex: 1,
      explanation: "A Set does not contain duplicate elements."
    },
    {
      question: "Which interface stores key-value pairs?",
      options: ["Map", "List", "Queue", "Set"],
      correctAnswerIndex: 0,
      explanation: "Map associates keys with values."
    }
  ]
};

function successfulResponse(data = quizResponse) {
  return {
    ok: true,
    json: vi.fn().mockResolvedValue(data)
  };
}

describe("AIQuizGenerator", () => {
  it("renders the topic form and suggested subjects", () => {
    render(<AIQuizGenerator />);

    expect(
      screen.getByRole("heading", { name: "Test what you know." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "What do you want to practise?" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Java" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(screen.getByLabelText("Difficulty")).toHaveValue("beginner");
  });

  it("generates a quiz, accepts answers, and displays the calculated score", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(successfulResponse());
    vi.stubGlobal("fetch", fetchMock);
    render(<AIQuizGenerator />);

    await user.type(
      screen.getByRole("textbox", { name: "What do you want to practise?" }),
      "Java Collections"
    );
    await user.selectOptions(screen.getByLabelText("Difficulty"), "intermediate");
    await user.click(screen.getByRole("button", { name: "Generate My Quiz →" }));

    expect(
      await screen.findByRole("heading", { name: "Java Collections Quiz" })
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/generate-quiz",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          topic: "Java Collections",
          difficulty: "intermediate",
          questionCount: 5
        })
      })
    );

    const firstQuestion = screen
      .getByRole("heading", {
        name: "Q1. Which collection does not allow duplicate elements?"
      })
      .closest("article");
    await user.click(within(firstQuestion).getByRole("radio", { name: "Set" }));
    await user.click(
      screen.getByRole("radio", { name: "List" })
    );
    await user.click(screen.getByRole("button", { name: "Submit Answers →" }));

    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText("Good effort! Keep practising.")).toBeInTheDocument();
    expect(screen.getByText("A Set does not contain duplicate elements.")).toBeInTheDocument();
  });

  it("shows an API error without calling a real service", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ error: "Quiz service unavailable." })
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AIQuizGenerator />);

    await user.type(
      screen.getByRole("textbox", { name: "What do you want to practise?" }),
      "Java"
    );
    await user.click(screen.getByRole("button", { name: "Generate My Quiz →" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Quiz service unavailable."
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
