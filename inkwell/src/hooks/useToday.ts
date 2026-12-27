"use client";

import { localToday } from "@/components/common/date-input";
import { useSyncExternalStore } from "react";

const never = () => () => undefined;
const utcToday = () => new Date().toISOString().slice(0, 10);

// The reader's calendar day ("2026-12-26"). The server doesn't know their
// timezone, so the first render uses the UTC day and the browser corrects it.
export const useToday = () => useSyncExternalStore(never, localToday, utcToday);
