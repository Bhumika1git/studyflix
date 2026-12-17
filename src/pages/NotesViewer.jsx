import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { isLocalResourcePdfUrl } from "../utils/resourcesApi";
import "./NotesViewer.css";

function NotesViewer() {
  const [searchParams] = useSearchParams();
  const pdfPath = searchParams.get("url") || "";
  const title = searchParams.get("title")?.trim() || "Study notes";
  const isValidPdf = isLocalResourcePdfUrl(pdfPath);
  const [retryCount, setRetryCount] = useState(0);
  const [documentState, setDocumentState] = useState({
    path: "",
    retryCount: -1,
    status: "checking",
    error: ""
  });
  const matchesCurrentRequest =
    documentState.path === pdfPath &&
    documentState.retryCount === retryCount;
  const status = !isValidPdf
    ? "error"
    : matchesCurrentRequest
      ? documentState.status
      : "checking";
  const errorMessage = !isValidPdf
    ? "This notes link is not a supported local PDF."
    : matchesCurrentRequest
      ? documentState.error
      : "";

  useEffect(() => {
    if (!isValidPdf) return undefined;

    const controller = new AbortController();
    let isActive = true;

    async function checkPdf() {
      try {
        const response = await fetch(pdfPath, {
          method: "HEAD",
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`The document could not be found (HTTP ${response.status}).`);
        }

        const contentType = response.headers.get("content-type") || "";
        if (
          contentType &&
          !contentType.toLowerCase().includes("application/pdf")
        ) {
          throw new Error("The requested file is not being served as a PDF.");
        }

        if (isActive) {
          setDocumentState({
            path: pdfPath,
            retryCount,
            status: "loading",
            error: ""
          });
        }
      } catch (error) {
        if (!isActive || controller.signal.aborted) return;
        setDocumentState({
          path: pdfPath,
          retryCount,
          status: "error",
          error:
            error instanceof Error
              ? error.message
              : "The notes could not be loaded. Please try again."
        });
      }
    }

    checkPdf();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [isValidPdf, pdfPath, retryCount]);

  const handleFrameError = (event) => {
    if (event.currentTarget.getAttribute("src") !== pdfPath) return;
    setDocumentState((current) =>
      current.path === pdfPath && current.retryCount === retryCount
        ? {
            ...current,
            status: "error",
            error:
              "Your browser could not display this PDF. Try opening it in a new tab or downloading it."
          }
        : current
    );
  };

  const handleFrameLoad = (event) => {
    if (event.currentTarget.getAttribute("src") !== pdfPath) return;
    setDocumentState((current) =>
      current.path === pdfPath && current.retryCount === retryCount
        ? { ...current, status: "loaded" }
        : current
    );
  };

  return (
    <div className="studyflix-page">
      <Navbar />
      <main className="sf-notes-viewer">
        <div className="sf-notes-viewer-content">
          <Link className="sf-notes-back-link" to="/learning">
            <span aria-hidden="true">←</span> Back to Learning Resources
          </Link>

          <header className="sf-notes-header">
            <div>
              <p className="sf-notes-kicker">StudyFlix Notes • PDF Reader</p>
              <h1>{title}</h1>
            </div>
            {isValidPdf && (
              <div className="sf-notes-actions">
                <a
                  href={pdfPath}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in new tab
                </a>
                <a
                  className="sf-notes-primary-action"
                  href={pdfPath}
                  download={pdfPath.split("/").pop()}
                >
                  Download PDF
                </a>
              </div>
            )}
          </header>

          {isValidPdf && (
            <p className="sf-notes-mobile-tip">
              Tip: On mobile browsers, tap <strong>Open in new tab</strong> or{" "}
              <strong>Download PDF</strong> to scroll through all pages smoothly.
            </p>
          )}

          {status === "checking" && (
            <p className="sf-notes-message" role="status">
              Checking the study notes…
            </p>
          )}

          {status === "error" && (
            <div className="sf-notes-error" role="alert">
              <p>{errorMessage}</p>
              {isValidPdf && (
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Try again
                </button>
              )}
            </div>
          )}

          {(status === "loading" || status === "loaded") && (
            <section
              className="sf-notes-document"
              aria-label={`${title} PDF document`}
            >
              {status === "loading" && (
                <p className="sf-notes-loading" role="status">
                  Loading PDF viewer…
                </p>
              )}
              <iframe
                className="sf-notes-iframe"
                src={pdfPath}
                title={`${title} PDF viewer`}
                onLoad={handleFrameLoad}
                onError={handleFrameError}
              />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default NotesViewer;
