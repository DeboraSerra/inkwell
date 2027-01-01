import { NotebookProvider } from "@/components/contexts/NotebookContext";
import { caveat } from "@/config/journal-font";
import type { ReactNode } from "react";

// Only holds the notebook: each page checks who is signed in.
export default function NotebookLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={caveat.variable}>
      <NotebookProvider>{children}</NotebookProvider>
    </div>
  );
}
