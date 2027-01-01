"use client";

import { createContext } from "react";

// The reader's stored timezone, for what the server draws before the browser says its own
// (hooks/useToday.ts). Null outside the app.
export const timeZoneContext = createContext<string | null>(null);
