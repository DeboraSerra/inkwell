"use client";

import { timeZoneContext } from "@/components/contexts/TimeZoneContext";
import { localToday } from "@/lib/date-input";
import { dayIn } from "@/server/auth/reader-day.rules";
import { useContext, useSyncExternalStore } from "react";

const never = () => () => undefined;

// The reader's calendar day ("2026-12-26"). The server only knows their stored timezone,
// so the first render uses that one and the browser corrects it.
export const useToday = () => {
  const timeZone = useContext(timeZoneContext);
  return useSyncExternalStore(never, localToday, () => dayIn(timeZone).toISOString().slice(0, 10));
};
