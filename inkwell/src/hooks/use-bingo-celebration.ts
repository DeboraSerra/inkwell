import { madeLines } from "@/server/challenges/bingo-lines.rules";
import type { ChallengeSquare } from "@/types/challenges.type";
import { type RefObject, useState } from "react";
import { useCelebration } from "./use-celebration";

// A started bingo's celebration (11g5): for all its lines, or the full card, when the page
// opens, and again for only what was just finished while it's open (asked by the user).
// `round` counts those, and `playing` are the lines of the last one.
export function useBingoCelebration(squares: readonly ChallengeSquare[], place: RefObject<HTMLElement | null>) {
  const isFull = squares.every(({ read }) => read);
  const all = madeLines(squares);
  const made = [...all.map(({ id }) => id), ...(isFull ? ["card"] : [])];
  const [seen, setSeen] = useState(made);
  const [{ round, added }, setLast] = useState<{ round: number; added?: string[] }>({ round: 0 });
  if (made.join() !== seen.join()) {
    setSeen(made);
    const isNew = made.filter((one) => !seen.includes(one));
    if (isNew.length > 0) setLast({ round: round + 1, added: isNew });
  }
  const phase = useCelebration(made.length > 0, place, round);
  // Once the page is left, all of them play when it opens again.
  if (phase === "waiting" && added) setLast({ round });
  // Twelve lines would hide a full card, so it has none.
  const lines = isFull ? [] : all;
  return { isFull, lines, playing: added ? lines.filter(({ id }) => added.includes(id)) : lines, phase, round };
}
