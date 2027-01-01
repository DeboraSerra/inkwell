import { directionOf, usesArrows, usesSwipes } from "@/lib/page-gestures";
import type { PageGestures } from "@/types/journal.type";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef } from "react";

// The part of the notebook to swipe across when the page can't follow the finger.
const SWIPED = 0.15;

const isZoomed = () => (globalThis.visualViewport?.scale ?? 1) > 1.01;

// Turns pages with the arrow keys, and with a finger anywhere on them: the page
// follows it, as it does by its corner. A mouse still selects text.
export function usePageGestures({ stage, step, lift, isInDialog = false }: PageGestures) {
  const watching = useRef<AbortController>(null);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      // With another key it's the browser's, such as going back. One held down
      // would run through the notebook.
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (usesArrows(event.target)) return;
      step(event.key === "ArrowLeft" ? "previous" : "next");
    };
    // Before the dialog sees it.
    globalThis.addEventListener("keydown", press, isInDialog);
    return () => globalThis.removeEventListener("keydown", press, isInDialog);
  });

  useEffect(() => () => watching.current?.abort(), []);

  // The notebook leaves only up and down to the browser (touch-pan-y). Zoomed
  // in, sideways is needed to see the rest of the page.
  useEffect(() => {
    const viewport = globalThis.visualViewport;
    const allow = () => {
      if (stage.current) stage.current.style.touchAction = isZoomed() ? "auto" : "";
    };
    viewport?.addEventListener("resize", allow);
    return () => viewport?.removeEventListener("resize", allow);
  }, [stage]);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    watching.current?.abort();
    // A second finger is a pinch.
    if (event.pointerType !== "touch" || !event.isPrimary || isZoomed() || usesSwipes(event.target)) return;
    const { pointerId, clientX: startX, clientY: startY } = event;
    const watcher = new AbortController();
    watching.current = watcher;
    const { signal } = watcher;
    let side: "previous" | "next" | undefined;

    const move = (moved: PointerEvent) => {
      if (moved.pointerId !== pointerId || side) return;
      const direction = directionOf(moved.clientX - startX, moved.clientY - startY);
      if (!direction) return;
      if (direction === "other" || lift(moved, direction)) watcher.abort();
      else side = direction;
    };
    // Only when there was nothing to lift: the page changes after the swipe.
    const end = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      watcher.abort();
      const swiped = (up.clientX - startX) * (side === "next" ? -1 : 1);
      if (side && swiped > (stage.current?.offsetWidth ?? 0) * SWIPED) step(side);
    };
    globalThis.addEventListener("pointermove", move, { signal });
    globalThis.addEventListener("pointerup", end, { signal });
    globalThis.addEventListener("pointercancel", (lost) => lost.pointerId === pointerId && watcher.abort(), { signal });
  };

  return { onPointerDown };
}
