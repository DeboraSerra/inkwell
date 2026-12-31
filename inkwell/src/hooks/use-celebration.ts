import { CELEBRATION_MS } from "@/lib/goal-celebration";
import { prefersStill } from "@/lib/prefers-still";
import type { CelebrationPhase } from "@/types/journal.type";
import { type RefObject, useEffect, useState } from "react";
import { usePageState } from "./use-page-state";

// Plays an animation, when there's one to play, each time its page of the notebook opens: once it
// has landed, not while it turns, nor when a page pulled a little is put back. It plays again on an open page when `round` goes up.
export function useCelebration(hasAnimation: boolean, place: RefObject<HTMLElement | null>, round = 0): CelebrationPhase {
  const page = usePageState();
  const [phase, setPhase] = useState<CelebrationPhase>("waiting");

  useEffect(() => {
    if (!hasAnimation || page === "turning" || page === "image") return;
    // The page beside the opened one is only drawn where two fit.
    const isDrawn = (page === "shown" || page === "beside") && (place.current?.checkVisibility?.() ?? true);
    const start = prefersStill() ? "done" : "playing";
    setPhase((now) => (isDrawn ? (now === "waiting" ? start : now) : "waiting"));
  }, [hasAnimation, page, place]);

  useEffect(() => {
    if (round > 0) setPhase((now) => (now === "waiting" || prefersStill() ? now : "playing"));
  }, [round]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another round while one plays starts its time over
  useEffect(() => {
    if (phase !== "playing" || !hasAnimation) return;
    const timer = setTimeout(() => setPhase("done"), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [phase, hasAnimation, round]);

  return hasAnimation && page !== "image" ? phase : "done";
}
