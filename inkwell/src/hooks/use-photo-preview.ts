import { isPhotoUrl } from "@/server/auth/profile.rules";
import { useEffect, useState } from "react";

// Long enough that an address being typed isn't requested letter by letter.
const PAUSE_MS = 400;

// The photo to show for an address as it's typed: none until it's a whole one.
export function usePhotoPreview(saved: string | null) {
  const [typed, setTyped] = useState(saved ?? "");
  const [preview, setPreview] = useState(saved);
  useEffect(() => {
    const address = typed.trim();
    const timer = setTimeout(() => setPreview(isPhotoUrl(address) ? address : null), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);
  const reset = () => {
    setTyped(saved ?? "");
    setPreview(saved);
  };
  return { typed, preview, setTyped, reset };
}
