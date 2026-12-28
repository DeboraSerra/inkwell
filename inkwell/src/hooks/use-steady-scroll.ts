import { useLayoutEffect, useRef } from "react";

// Keeps a row where it is on the screen when what's above it grows or shrinks, by
// scrolling its box as much. Call the function with the row right before the
// change. Browsers' own anchoring isn't enough: Safari has only had it recently.
export function useSteadyScroll(scroller: string) {
  const held = useRef<{ row: HTMLElement; top: number }>(undefined);

  // On every render, since the change can be to anything above.
  useLayoutEffect(() => {
    const before = held.current;
    held.current = undefined;
    const box = before?.row.closest(scroller);
    if (before && box) box.scrollTop += before.row.getBoundingClientRect().top - before.top;
  });

  return (row: HTMLElement) => {
    held.current = { row, top: row.getBoundingClientRect().top };
  };
}
