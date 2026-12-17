export function getDeviceDimensions() {
  if (typeof window === "undefined") {
    return {
      width: 1280,
      height: 800,
      deviceType: "desktop",
      orientation: "landscape",
      isMobile: false,
      isTablet: false,
      isDesktop: true
    };
  }

  const width = Math.round(
    window.visualViewport?.width ||
      window.innerWidth ||
      document.documentElement.clientWidth ||
      1280
  );
  const height = Math.round(
    window.visualViewport?.height ||
      window.innerHeight ||
      document.documentElement.clientHeight ||
      800
  );

  const deviceType =
    width <= 640 ? "mobile" : width <= 1024 ? "tablet" : "desktop";
  const orientation = width >= height ? "landscape" : "portrait";

  return {
    width,
    height,
    deviceType,
    orientation,
    isMobile: deviceType === "mobile",
    isTablet: deviceType === "tablet",
    isDesktop: deviceType === "desktop"
  };
}

export function syncDeviceViewportToRoot() {
  if (typeof document === "undefined") return getDeviceDimensions();

  const metrics = getDeviceDimensions();
  const root = document.documentElement;
  const horizontalPadding = metrics.isMobile ? 28 : metrics.isTablet ? 40 : 64;
  const availableWidth = Math.max(260, metrics.width - horizontalPadding);
  const maxVideoWidth = metrics.isDesktop
    ? Math.min(availableWidth * 0.56, 860)
    : availableWidth;
  const videoHeight = Math.round(
    Math.min(maxVideoWidth * (9 / 16), metrics.height * 0.62)
  );
  const pdfHeight = Math.round(
    Math.max(340, Math.min(metrics.height * 0.68, 860))
  );
  const cardMaxWidth = Math.round(
    metrics.isMobile ? availableWidth : Math.min(availableWidth, 410)
  );

  root.dataset.device = metrics.deviceType;
  root.dataset.orientation = metrics.orientation;
  root.style.setProperty("--device-width", `${metrics.width}px`);
  root.style.setProperty("--device-height", `${metrics.height}px`);
  root.style.setProperty("--video-height", `${Math.max(190, videoHeight)}px`);
  root.style.setProperty("--pdf-height", `${pdfHeight}px`);
  root.style.setProperty("--card-max-width", `${cardMaxWidth}px`);

  return metrics;
}
