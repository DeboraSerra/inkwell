import { useCallback, useLayoutEffect, useRef } from "react";

const DURATION_MS = 200;

// Eases an element from its old height to its new one when `state` changes, so
// what's below it doesn't jump. Call `remember` right before changing the state.
export function useSmoothHeight<T extends HTMLElement>(state: unknown) {
  const box = useRef<T>(null);
  const before = useRef<number>(undefined);
  const remember = useCallback(() => {
    before.current = box.current?.offsetHeight;
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: it runs when the state changes, not when it's read
  useLayoutEffect(() => {
    const element = box.current;
    const from = before.current;
    before.current = undefined;
    if (!element || from === undefined || from === element.offsetHeight) return;
    if (globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.animate(
      [
        { height: `${from}px`, overflow: "clip" },
        { height: `${element.offsetHeight}px`, overflow: "clip" },
      ],
      { duration: DURATION_MS, easing: "ease-out" },
    );
  }, [state]);

  return { box, remember };
}
