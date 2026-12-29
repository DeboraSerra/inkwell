import { useAnimationTime } from "@/hooks/use-animation-time";
import { litBy } from "@/lib/goal-celebration";
import type { CelebrationPhase } from "@/types/journal.type";
import { useState } from "react";

const inDays = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

// The number of days, going up with the dots that light up. Screen readers always
// get the real one. `lighting` is how many do, when the others are lit already.
export const CountUp = ({ days, lighting, phase }: Readonly<{ days: number; lighting: number; phase: CelebrationPhase }>) => {
  const [lit, setLit] = useState(0);
  useAnimationTime(phase === "playing", (elapsed) => setLit(litBy(elapsed, lighting)));
  if (phase === "done") return inDays(days);
  return (
    <>
      <span className='sr-only'>{inDays(days)}</span>
      <span aria-hidden className='motion-reduce:hidden'>
        {inDays(days - lighting + (phase === "playing" ? lit : 0))}
      </span>
      <span aria-hidden className='motion-safe:hidden'>
        {inDays(days)}
      </span>
    </>
  );
};
