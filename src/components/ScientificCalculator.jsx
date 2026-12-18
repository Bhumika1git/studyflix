import { useState } from "react";
import "./ScientificCalculator.css";

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

function tokenizeExpression(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        num += expr[i];
        i += 1;
      }
      if ((num.match(/\./g) || []).length > 1) throw new Error("Invalid number");
      tokens.push({ type: "num", value: Number(num) });
      continue;
    }
    if (/[a-zA-Z0-9_]/.test(ch)) {
      let name = "";
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        name += expr[i];
        i += 1;
      }
      tokens.push({ type: "ident", value: name });
      continue;
    }
    if ("+-*/^()%!".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    throw new Error("Invalid character");
  }
  return tokens;
}

function evaluateScientificExpression(rawExpr, angleMode) {
  const tokens = tokenizeExpression(rawExpr);
  if (!tokens.length) return 0;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => {
    const t = tokens[pos];
    pos += 1;
    return t;
  };

  function parseExpression() {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parsePower();
    while (
      peek()?.type === "op" &&
      (peek().value === "*" || peek().value === "/" || peek().value === "%")
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") left /= right;
      else left %= right;
    }
    return left;
  }

  function parsePower() {
    let base = parseUnary();
    if (peek()?.type === "op" && peek().value === "^") {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === "op" && peek().value === "-") {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === "op" && peek().value === "+") {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let val = parsePrimary();
    while (peek()?.type === "op" && peek().value === "!") {
      consume();
      val = factorial(val);
    }
    return val;
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error("Unexpected end");

    if (t.type === "num") {
      consume();
      return t.value;
    }

    if (t.type === "op" && t.value === "(") {
      consume();
      const val = parseExpression();
      if (peek()?.type !== "op" || peek().value !== ")") {
        throw new Error("Missing closing parenthesis");
      }
      consume();
      return val;
    }

    if (t.type === "ident") {
      consume();
      if (t.value === "pi") return Math.PI;
      if (t.value === "tau") return Math.PI * 2;
      if (t.value === "e") return Math.E;

      if (peek()?.type === "op" && peek().value === "(") {
        consume();
        const arg = parseExpression();
        if (peek()?.type !== "op" || peek().value !== ")") {
          throw new Error("Missing closing parenthesis");
        }
        consume();

        const rad = angleMode === "DEG" ? (arg * Math.PI) / 180 : arg;
        const fromRad = (r) => (angleMode === "DEG" ? (r * 180) / Math.PI : r);

        switch (t.value) {
          case "sin":
            return Math.sin(rad);
          case "cos":
            return Math.cos(rad);
          case "tan":
            return Math.tan(rad);
          case "asin":
            return fromRad(Math.asin(arg));
          case "acos":
            return fromRad(Math.acos(arg));
          case "atan":
            return fromRad(Math.atan(arg));
          case "sinh":
            return Math.sinh(arg);
          case "cosh":
            return Math.cosh(arg);
          case "tanh":
            return Math.tanh(arg);
          case "sqrt":
            return Math.sqrt(arg);
          case "cbrt":
            return Math.cbrt(arg);
          case "exp":
            return Math.exp(arg);
          case "log":
            return Math.log10(arg);
          case "log2":
            return Math.log2(arg);
          case "ln":
            return Math.log(arg);
          case "abs":
            return Math.abs(arg);
          case "floor":
            return Math.floor(arg);
          case "ceil":
            return Math.ceil(arg);
          case "round":
            return Math.round(arg);
          default:
            throw new Error("Unknown function");
        }
      }
      throw new Error("Unknown identifier");
    }

    throw new Error("Invalid syntax");
  }

  const result = parseExpression();
  if (pos < tokens.length || !Number.isFinite(result)) {
    throw new Error("Math Error");
  }
  return Number(result.toPrecision(12));
}

const FN_TOKEN_PATTERN =
  /(asin\(|acos\(|atan\(|sinh\(|cosh\(|tanh\(|sin\(|cos\(|tan\(|sqrt\(|cbrt\(|exp\(|log2\(|log\(|ln\(|abs\(|floor\(|ceil\(|round\(|pi|tau)$/;

export default function ScientificCalculator() {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState("0");
  const [lastAnswer, setLastAnswer] = useState("0");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [angleMode, setAngleMode] = useState("DEG");
  const [showExtraFns, setShowExtraFns] = useState(false);
  const [memory, setMemory] = useState(0);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const append = (value, isOperator = false) => {
    setError("");
    if (justEvaluated && !isOperator) {
      setExpression(value);
    } else {
      setExpression((prev) => prev + value);
    }
    setJustEvaluated(false);
  };

  const handleClear = () => {
    setExpression("");
    setResult("0");
    setJustEvaluated(false);
    setError("");
  };

  const handleBackspace = () => {
    setError("");
    setJustEvaluated(false);
    setExpression((prev) => {
      const fnMatch = prev.match(FN_TOKEN_PATTERN);
      if (fnMatch) {
        return prev.slice(0, -fnMatch[0].length);
      }
      return prev.slice(0, -1);
    });
  };

  const handleToggleSign = () => {
    setError("");
    if (!expression) {
      setExpression("-");
      return;
    }
    if (expression.startsWith("-")) {
      setExpression(expression.slice(1));
    } else {
      setExpression(`-${expression}`);
    }
  };

  const handleEvaluate = () => {
    if (!expression.trim()) return;
    try {
      const value = evaluateScientificExpression(expression, angleMode);
      const formatted = String(value);
      setResult(formatted);
      setLastAnswer(formatted);
      setHistory((prev) => [{ expr: expression, value: formatted }, ...prev].slice(0, 5));
      setExpression(formatted);
      setJustEvaluated(true);
      setError("");
    } catch {
      setError("Invalid expression");
    }
  };

  const getCurrentNumeric = () => {
    const val = Number(expression || result);
    return Number.isFinite(val) ? val : 0;
  };

  return (
    <section id="calculator" className="sf-calc-section" aria-label="Scientific Calculator">
      <div className="sf-calc-card">
        <div className="sf-tool-header">
          <div>
            <span className="sf-tool-kicker">Calculator</span>
            <h3>Scientific Calculator</h3>
          </div>
          <div className="sf-calc-header-controls">
            <button
              type="button"
              className={`sf-timer-preset-btn ${showExtraFns ? "active" : ""}`}
              onClick={() => setShowExtraFns((prev) => !prev)}
            >
              {showExtraFns ? "Basic Sci" : "2nd Fns"}
            </button>
            <button
              type="button"
              className="sf-timer-preset-btn active"
              onClick={() => setAngleMode((m) => (m === "DEG" ? "RAD" : "DEG"))}
              aria-label={`Angle mode ${angleMode}`}
            >
              {angleMode}
            </button>
          </div>
        </div>

        <div className="sf-calc-display">
          <div className="sf-calc-status-row">
            <span>{memory !== 0 ? `M: ${memory}` : " "}</span>
            <span>{angleMode}</span>
          </div>
          <input
            type="text"
            className="sf-calc-expr"
            value={expression}
            onChange={(e) => {
              setError("");
              setJustEvaluated(false);
              setExpression(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleEvaluate();
              }
            }}
            placeholder="0"
            aria-label="Calculator expression"
          />
          <div className="sf-calc-result" aria-live="polite">
            {error || `= ${result}`}
          </div>
        </div>

        {/* Memory & Extra Functions Row */}
        <div className="sf-calc-memory-row">
          <button type="button" onClick={() => setMemory(0)}>MC</button>
          <button type="button" onClick={() => append(String(memory))}>MR</button>
          <button type="button" onClick={() => setMemory((m) => m + getCurrentNumeric())}>M+</button>
          <button type="button" onClick={() => setMemory((m) => m - getCurrentNumeric())}>M-</button>
          <button type="button" onClick={() => append(String(Number(Math.random().toFixed(4))))}>Rand</button>
        </div>

        {showExtraFns && (
          <div className="sf-calc-extra-grid">
            <button type="button" className="sf-calc-fn" onClick={() => append("asin(")}>sin⁻¹</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("acos(")}>cos⁻¹</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("atan(")}>tan⁻¹</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("sinh(")}>sinh</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("cosh(")}>cosh</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("tanh(")}>tanh</button>

            <button type="button" className="sf-calc-fn" onClick={() => append("cbrt(")}>∛</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("^3", true)}>x³</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("exp(")}>eˣ</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("10^")}>10ˣ</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("log2(")}>log₂</button>
            <button type="button" className="sf-calc-fn" onClick={() => append("round(")}>round</button>
          </div>
        )}

        <div className="sf-calc-grid">
          <button type="button" className="sf-calc-fn" onClick={() => append("sin(")}>sin</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("cos(")}>cos</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("tan(")}>tan</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("log(")}>log</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("ln(")}>ln</button>

          <button type="button" className="sf-calc-fn" onClick={() => append("sqrt(")}>√</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("^2", true)}>x²</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("^", true)}>xʸ</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("pi")}>π</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("e")}>e</button>

          <button type="button" className="sf-calc-fn" onClick={() => append("(")}>(</button>
          <button type="button" className="sf-calc-fn" onClick={() => append(")", true)}>)</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("!", true)}>n!</button>
          <button type="button" className="sf-calc-fn" onClick={handleBackspace} aria-label="Delete last entry">Delete</button>
          <button type="button" className="sf-calc-clear" onClick={handleClear}>C</button>

          <button type="button" onClick={() => append("7")}>7</button>
          <button type="button" onClick={() => append("8")}>8</button>
          <button type="button" onClick={() => append("9")}>9</button>
          <button type="button" className="sf-calc-op" onClick={() => append("/", true)}>÷</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("%", true)}>%</button>

          <button type="button" onClick={() => append("4")}>4</button>
          <button type="button" onClick={() => append("5")}>5</button>
          <button type="button" onClick={() => append("6")}>6</button>
          <button type="button" className="sf-calc-op" onClick={() => append("*", true)}>×</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("abs(")}>|x|</button>

          <button type="button" onClick={() => append("1")}>1</button>
          <button type="button" onClick={() => append("2")}>2</button>
          <button type="button" onClick={() => append("3")}>3</button>
          <button type="button" className="sf-calc-op" onClick={() => append("-", true)}>−</button>
          <button type="button" className="sf-calc-fn" onClick={() => append("1/(")}>1/x</button>

          <button type="button" onClick={handleToggleSign}>±</button>
          <button type="button" onClick={() => append("0")}>0</button>
          <button type="button" onClick={() => append(".")}>.</button>
          <button type="button" className="sf-calc-op" onClick={() => append("+", true)}>+</button>
          <button type="button" className="sf-calc-fn" onClick={() => append(lastAnswer)} title={`Insert last answer (${lastAnswer})`}>Ans</button>
        </div>

        <button type="button" className="sf-calc-eq-wide" onClick={handleEvaluate}>
          = Calculate
        </button>

        {history.length > 0 && (
          <div className="sf-calc-history" aria-label="Calculation history">
            {history.map((item, idx) => (
              <button
                key={`${item.expr}-${idx}`}
                type="button"
                className="sf-calc-history-chip"
                onClick={() => {
                  setExpression(item.expr);
                  setResult(item.value);
                  setJustEvaluated(false);
                }}
              >
                {item.expr} = <strong>{item.value}</strong>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
