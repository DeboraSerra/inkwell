import { rememberNotebookWidth } from "@/server/notebook/notebook.controller";
import { useEffect, useRef } from "react";

// The width from which the notebook has two pages side by side: Tailwind's @4xl,
// which Notebook.tsx's classes use.
const WIDE_REM = 56;

// Tells the server when the notebook has room for two pages and it counted them
// for one, or the other way around (11d2): only the browser knows. `isWide` is what
// the server took it for, undefined with no notebook open. Goes on the element
// around the notebook.
export function useNotebookWidth(isWide: boolean | undefined) {
  const place = useRef<HTMLDivElement>(null);
  // Not told twice, in case the browser keeps no cookies.
  const told = useRef<boolean>(undefined);
  useEffect(() => {
    const element = place.current;
    if (!element || isWide === undefined) return;
    const check = () => {
      if (element.clientWidth === 0) return;
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const isNowWide = element.clientWidth >= WIDE_REM * rem;
      if (isNowWide === isWide) told.current = undefined;
      else if (told.current !== isNowWide) {
        told.current = isNowWide;
        // Nothing to tell the reader if it fails: the pages are only less full.
        rememberNotebookWidth(isNowWide).catch(() => {});
      }
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [isWide]);
  return place;
}
