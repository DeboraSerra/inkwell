"use client";

import { useBrowserTimeZone } from "@/hooks/use-browser-time-zone";
import { saveTimeZone } from "@/server/auth/auth.controller";
import { useEffect } from "react";

// Keeps the reader's stored timezone the same as their browser's (F35), so the server's
// "today" is theirs. Only the browser knows it.
export function useSaveTimeZone(saved: string | null) {
  const timeZone = useBrowserTimeZone();
  useEffect(() => {
    // Nothing to tell the reader if it fails: the next page load tries again.
    if (timeZone && timeZone !== saved) saveTimeZone(timeZone).catch(() => {});
  }, [saved, timeZone]);
}
