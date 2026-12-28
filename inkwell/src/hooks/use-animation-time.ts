import { useEffect, useEffectEvent } from "react";

// Calls `onFrame` on every frame while it runs, with the milliseconds since it began.
export function useAnimationTime(isRunning: boolean, onFrame: (elapsed: number) => void) {
  const draw = useEffectEvent(onFrame);

  useEffect(() => {
    if (!isRunning) return;
    let began: number | undefined;
    let frame = requestAnimationFrame(function next(now) {
      began ??= now;
      draw(now - began);
      frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [isRunning]);
}
