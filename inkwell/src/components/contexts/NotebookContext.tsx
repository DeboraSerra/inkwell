"use client";

import { Notebook } from "@/components/pages/journal/Notebook";
import { useNotebookWidth } from "@/hooks/use-notebook-width";
import type { NotebookState, OpenNotebook } from "@/types/journal.type";
import { createContext, type ReactNode, useMemo, useState } from "react";

// Keeps a year's notebook open while the address goes from page to page (11a6).
// Next replaces the page's own components each time, which would end a turn
// halfway. Read with useNotebook (hooks/use-notebook.ts).
export const notebookContext = createContext<NotebookState>({ notebook: null, open: () => {} });

export const NotebookProvider = ({ children }: Readonly<{ children: ReactNode }>) => {
  const [notebook, setNotebook] = useState<OpenNotebook | null>(null);
  const place = useNotebookWidth(notebook?.isWide);
  const state = useMemo(() => ({ notebook, open: setNotebook }), [notebook]);
  return (
    <notebookContext.Provider value={state}>
      <div ref={place}>
        {notebook && <Notebook notebook={notebook} />}
        {children}
      </div>
    </notebookContext.Provider>
  );
};
