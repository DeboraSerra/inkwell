"use client";

import { useBrowserTimeZone } from "@/hooks/use-browser-time-zone";
import { saveDefaultTimeZone } from "@/server/auth/auth.controller";
import { useEffect } from "react";

// Stores the browser's timezone for a reader who has none (Phase 10b). Only the
// browser knows it, so it can't be done when the account is created.
export function useDefaultTimeZone(saved: string | null) {
  const timeZone = useBrowserTimeZone();
  useEffect(() => {
    // Nothing to tell the reader if it fails: the next page load tries again.
    if (!saved && timeZone) saveDefaultTimeZone(timeZone).catch(() => {});
  }, [saved, timeZone]);
}
