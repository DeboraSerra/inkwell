"use client";

import { createContext } from "react";

// Whether a notebook is the public home page's example (F32e), which is only to look at: its
// books have no pages to go to, and nothing in it changes. Read with useIsExample.
export const exampleContext = createContext(false);
