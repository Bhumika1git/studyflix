import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import ThemeProvider from "../context/ThemeProvider";
import useTheme from "../context/useTheme";

function ThemeConsumer() {
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <p role="status">{theme}</p>
      <button type="button" onClick={toggleTheme}>
        Toggle theme
      </button>
    </>
  );
}

describe("ThemeProvider", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("defaults to Paper and updates consumers when the theme changes", async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByRole("status")).toHaveTextContent("paper");

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));

    expect(screen.getByRole("status")).toHaveTextContent("screen");
    expect(document.documentElement).toHaveAttribute("data-theme", "screen");
    expect(localStorage.getItem("studyflix-theme")).toBe("screen");
  });

  it("restores the saved Screen theme", () => {
    localStorage.setItem("studyflix-theme", "screen");

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(screen.getByRole("status")).toHaveTextContent("screen");
  });
});
