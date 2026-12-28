import { useAnimationTime } from "@/hooks/use-animation-time";
import { drawConfetti, drawFireworks, planConfetti, planFireworks } from "@/lib/goal-celebration";
import type { FinaleKind } from "@/types/journal.type";
import { useRef, useState } from "react";

// Over the whole page: fireworks or confetti, once what comes before them is over.
// `sooner` is how much shorter than LIGHTING_MS that is. Nothing under them is
// blocked, and they're gone when the celebration ends.
export const Finale = ({ kind, sooner = 0 }: Readonly<{ kind: FinaleKind; sooner?: number }>) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bursts] = useState(() => planFireworks(Math.random));
  const [confetti] = useState(() => planConfetti(Math.random));

  useAnimationTime(true, (time) => {
    const elapsed = time + sooner;
    const sky = canvas.current;
    const context = sky?.getContext("2d");
    if (!sky || !context) return;
    const { clientWidth: width, clientHeight: height } = sky;
    const scale = globalThis.devicePixelRatio || 1;
    if (sky.width !== Math.round(width * scale) || sky.height !== Math.round(height * scale)) {
      sky.width = Math.round(width * scale);
      sky.height = Math.round(height * scale);
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (kind === "fireworks") drawFireworks(context, bursts, elapsed, width, height);
    else drawConfetti(context, confetti, elapsed, width, height);
  });

  return <canvas ref={canvas} aria-hidden className='pointer-events-none absolute inset-0 z-20 size-full' />;
};
