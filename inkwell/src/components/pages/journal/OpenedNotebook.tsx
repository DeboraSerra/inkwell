"use client";

import { useNotebook } from "@/hooks/use-notebook";
import type { OpenNotebook } from "@/types/journal.type";
import { useLayoutEffect } from "react";
import { Notebook } from "./Notebook";

// Hands the page to the notebook the layout keeps open. The first page is shown
// here until then, so it's in the HTML the server sends.
export const OpenedNotebook = ({ notebook }: Readonly<{ notebook: OpenNotebook }>) => {
  const { notebook: kept, open } = useNotebook();
  useLayoutEffect(() => open(notebook), [notebook, open]);
  return kept ? null : <Notebook notebook={notebook} />;
};
