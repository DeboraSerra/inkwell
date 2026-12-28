"use client";

import type { NotebookPageState } from "@/types/journal.type";
import { createContext, type ReactNode } from "react";

// Tells what's on a page of the notebook whether it's in view, or a page is
// turning. Read with usePageState (hooks/use-page-state.ts).
export const pageStateContext = createContext<NotebookPageState>("shown");

export const PageStateProvider = ({ state, children }: Readonly<{ state: NotebookPageState; children: ReactNode }>) => (
  <pageStateContext.Provider value={state}>{children}</pageStateContext.Provider>
);
