import { useEffect, useState } from "react";

// Whether this browser can open a camera (HTTPS or localhost), so the
// "Scan live" menu item only shows where it works. Checked after mounting, so
// the server and the browser render the same.
export function useCameraSupported() {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia));
  }, []);
  return supported;
}
