import { CELEBRATION_MS } from "@/lib/goal-celebration";
import { prefersStill } from "@/lib/prefers-still";
import type { CelebrationPhase, GoalMilestone } from "@/types/journal.type";
import { type RefObject, useEffect, useState } from "react";
import { usePageState } from "./use-page-state";

// Plays a milestone's animation each time its page of the notebook opens: once it
// has landed, not while it turns, nor when a page pulled a little is put back.
export function useCelebration(milestone: GoalMilestone | null, place: RefObject<HTMLElement | null>): CelebrationPhase {
  const page = usePageState();
  const [phase, setPhase] = useState<CelebrationPhase>("waiting");

  useEffect(() => {
    if (!milestone || page === "turning") return;
    // The page beside the opened one is only drawn where two fit.
    const isDrawn = (page === "shown" || page === "beside") && (place.current?.checkVisibility?.() ?? true);
    const start = prefersStill() ? "done" : "playing";
    setPhase((now) => (isDrawn ? (now === "waiting" ? start : now) : "waiting"));
  }, [milestone, page, place]);

  useEffect(() => {
    if (phase !== "playing" || !milestone) return;
    const timer = setTimeout(() => setPhase("done"), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [phase, milestone]);

  return milestone ? phase : "done";
}
