import { useEffect, useState } from "react";
import {
  getDeviceDimensions,
  syncDeviceViewportToRoot
} from "../utils/deviceViewport";

export default function useDeviceViewport() {
  const [viewport, setViewport] = useState(() => syncDeviceViewportToRoot());

  useEffect(() => {
    const handleResize = () => {
      const next = syncDeviceViewportToRoot();
      setViewport((current) =>
        current.width === next.width &&
        current.height === next.height &&
        current.deviceType === next.deviceType &&
        current.orientation === next.orientation
          ? current
          : next
      );
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, []);

  return viewport || getDeviceDimensions();
}
