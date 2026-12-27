import { NotebookProvider } from "@/components/contexts/NotebookContext";
import { Caveat } from "next/font/google";
import type { ReactNode } from "react";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

// Only holds the notebook: each page checks who is signed in.
export default function NotebookLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className={caveat.variable}>
      <NotebookProvider>{children}</NotebookProvider>
    </div>
  );
}
