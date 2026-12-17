import { useCallback, useEffect, useId, useRef, useState } from "react";

let youtubeIframeApiPromise;

function loadYouTubeIframeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeIframeApiPromise) return youtubeIframeApiPromise;

  youtubeIframeApiPromise = new Promise((resolve, reject) => {
    const previousReadyCallback = window.onYouTubeIframeAPIReady;
    const existingScript = document.querySelector(
      'script[src*="youtube.com/iframe_api"]'
    );
    const script = existingScript || document.createElement("script");
    let settled = false;
    let timeoutId;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      script.removeEventListener("error", handleScriptError);
      if (window.onYouTubeIframeAPIReady === handleApiReady) {
        window.onYouTubeIframeAPIReady = previousReadyCallback;
      }
    };

    const settle = (error) => {
      if (settled) return;
      settled = true;
      cleanup();

      if (error) {
        if (script.dataset.studyflixYoutubeApi === "true") script.remove();
        reject(error);
        return;
      }

      resolve(window.YT);
    };

    function handleApiReady() {
      try {
        previousReadyCallback?.();
      } finally {
        if (window.YT?.Player) {
          settle();
        } else {
          settle(new Error("YouTube's player API did not initialize."));
        }
      }
    }

    function handleScriptError() {
      settle(new Error("The YouTube player API could not be loaded."));
    }

    window.onYouTubeIframeAPIReady = handleApiReady;
    script.addEventListener("error", handleScriptError, { once: true });

    if (!existingScript) {
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.dataset.studyflixYoutubeApi = "true";
      document.head.appendChild(script);
    }

    timeoutId = window.setTimeout(() => {
      settle(new Error("Timed out while loading YouTube's player API."));
    }, 20000);
  }).catch((error) => {
    youtubeIframeApiPromise = null;
    throw error;
  });

  return youtubeIframeApiPromise;
}

function getPlayerErrorMessage(errorCode) {
  switch (errorCode) {
    case 2:
      return "YouTube rejected this video ID.";
    case 5:
      return "YouTube could not play this video in the embedded player.";
    case 100:
      return "This video is unavailable, private, or has been removed.";
    case 101:
    case 150:
      return "The video owner does not allow playback on other websites.";
    case 153:
      return "YouTube could not verify this embedded player.";
    default:
      return "YouTube reported a playback error for this video.";
  }
}

export default function YouTubePlayer({
  videoId,
  title,
  startSeconds,
  watchUrl
}) {
  const playerId = `studyflix-youtube-${useId().replace(/:/g, "")}`;
  const playerHostRef = useRef(null);
  const initializationTimeoutRef = useRef(null);
  const statusRef = useRef("loading");
  const [playerUiState, setPlayerUiState] = useState({
    configKey: "",
    playbackState: "loading",
    errorMessage: "",
    hasPlayed: false,
    hasEnded: false
  });
  const configKey = `${videoId}:${startSeconds}:${title}`;
  const currentUiState =
    playerUiState.configKey === configKey
      ? playerUiState
      : {
          playbackState: "loading",
          errorMessage: "",
          hasPlayed: false,
          hasEnded: false
        };
  const { playbackState, errorMessage, hasPlayed, hasEnded } = currentUiState;

  const updatePlaybackState = useCallback((nextState, details = {}) => {
    statusRef.current = nextState;
    setPlayerUiState((current) => {
      const currentConfigMatches = current.configKey === configKey;
      return {
        configKey,
        playbackState: nextState,
        errorMessage: "",
        hasPlayed:
          details.hasPlayed ??
          (currentConfigMatches && current.hasPlayed),
        hasEnded:
          details.hasEnded ??
          (currentConfigMatches && current.hasEnded && nextState === "paused")
      };
    });
  }, [configKey]);

  const clearInitializationTimeout = useCallback(() => {
    window.clearTimeout(initializationTimeoutRef.current);
    initializationTimeoutRef.current = null;
  }, []);

  const failPlayback = useCallback(
    (message) => {
      clearInitializationTimeout();
      statusRef.current = "error";
      setPlayerUiState({
        configKey,
        playbackState: "error",
        errorMessage: message,
        hasPlayed: false,
        hasEnded: false
      });
    },
    [clearInitializationTimeout, configKey]
  );

  useEffect(() => {
    let cancelled = false;
    let player = null;
    const playerHost = playerHostRef.current;
    const startAt = Math.max(0, Math.floor(Number(startSeconds) || 0));

    statusRef.current = "loading";

    const startLoadingTimeout = (message) => {
      clearInitializationTimeout();
      initializationTimeoutRef.current = window.setTimeout(() => {
        if (!cancelled && statusRef.current === "loading") {
          failPlayback(message);
        }
      }, 20000);
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !playerHost) return;

        const mountPoint = document.createElement("div");
        mountPoint.id = playerId;
        playerHost.replaceChildren(mountPoint);

        startLoadingTimeout("The YouTube player did not become ready in time.");
        player = new YT.Player(playerId, {
          videoId,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 1,
            playsinline: 1,
            rel: 0,
            start: startAt,
            origin: window.location.origin
          },
          events: {
            onReady(event) {
              if (cancelled) return;
              clearInitializationTimeout();
              event.target.mute?.();

              const iframe = event.target.getIframe?.();
              if (iframe) {
                iframe.classList.add("sf-youtube-iframe");
                iframe.title = title;
                iframe.allow =
                  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
                iframe.referrerPolicy = "strict-origin-when-cross-origin";
                iframe.allowFullscreen = true;
              }

              updatePlaybackState("paused");
            },
            onStateChange(event) {
              if (cancelled || statusRef.current === "error") return;

              const states = YT.PlayerState;
              if (event.data === states.PLAYING) {
                clearInitializationTimeout();
                updatePlaybackState("playing", {
                  hasPlayed: true,
                  hasEnded: false
                });
              } else if (event.data === states.BUFFERING) {
                updatePlaybackState("loading");
                startLoadingTimeout(
                  "YouTube could not start or resume this video."
                );
              } else if (event.data === states.ENDED) {
                clearInitializationTimeout();
                setPlayerUiState({
                  configKey,
                  playbackState: "paused",
                  errorMessage: "",
                  hasPlayed: true,
                  hasEnded: true
                });
                statusRef.current = "paused";
              } else if (
                event.data === states.PAUSED ||
                event.data === states.CUED ||
                event.data === states.UNSTARTED
              ) {
                clearInitializationTimeout();
                updatePlaybackState("paused");
              }
            },
            onError(event) {
              if (cancelled) return;
              failPlayback(getPlayerErrorMessage(event.data));
            }
          }
        });
      })
      .catch((error) => {
        if (cancelled) return;
        failPlayback(
          error instanceof Error
            ? error.message
            : "The YouTube player could not be initialized."
        );
      });

    return () => {
      cancelled = true;
      clearInitializationTimeout();

      if (player && typeof player.destroy === "function") player.destroy();
      if (playerHost) playerHost.replaceChildren();
    };
  }, [
    clearInitializationTimeout,
    configKey,
    failPlayback,
    playerId,
    startSeconds,
    title,
    updatePlaybackState,
    videoId
  ]);

  const stateLabel =
    playbackState === "playing"
      ? "Playing"
      : playbackState === "paused"
        ? hasEnded
          ? "Video ended"
          : hasPlayed
            ? "Paused"
            : ""
        : playbackState === "loading"
          ? "Loading YouTube player…"
          : "Video playback unavailable";

  return (
    <div
      className="sf-youtube-player-shell"
      data-playback-state={playbackState}
    >
      <div className="sf-youtube-player-host" ref={playerHostRef} />
      {playbackState === "loading" && (
        <div
          className="sf-youtube-player-message sf-youtube-player-loading"
          role="status"
        >
          <span className="sf-youtube-player-spinner" aria-hidden="true" />
          <span>Loading YouTube player…</span>
        </div>
      )}
      {(playbackState === "playing" ||
        (playbackState === "paused" && (hasPlayed || hasEnded))) && (
        <div
          className="sf-youtube-player-state-badge"
          data-state={playbackState}
          role="status"
        >
          {stateLabel}
        </div>
      )}
      {playbackState === "error" && (
        <div className="sf-youtube-player-message sf-youtube-player-error" role="alert">
          <h2>Video playback unavailable</h2>
          <p>{errorMessage || "YouTube could not play this video."}</p>
          <a
            className="sf-youtube-player-watch-button"
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Watch on YouTube
          </a>
        </div>
      )}
      <span className="sf-youtube-player-live-status" aria-live="polite">
        {stateLabel}
      </span>
    </div>
  );
}
