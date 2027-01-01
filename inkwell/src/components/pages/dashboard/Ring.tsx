import { goalLoop } from "@/server/goals/goal.rules";

// A circle whose edge is 100 units long, so a percentage is a length on it.
const RADIUS = 100 / (2 * Math.PI);
const CIRCLE = { cx: 18, cy: 18, r: RADIUS, fill: "none", strokeWidth: 3 };

// One for each time around the goal, then from the first again.
const LOOP_COLORS = [
  "stroke-chart-2",
  "stroke-primary",
  "stroke-chart-3",
  "stroke-chart-4",
  "stroke-chart-5",
];

const loopColor = (loop: number) =>
  LOOP_COLORS[(loop - 1) % LOOP_COLORS.length];

// How far along something is, in a circle that starts again past its end. Goes in a
// square that's `relative`, behind what's written in it.
export const Ring = ({
  done,
  goal,
}: Readonly<{ done: number; goal: number }>) => {
  const { loop, percent } = goalLoop(done, goal);
  const arc = {
    ...CIRCLE,
    strokeDasharray: `${percent} 100`,
    strokeLinecap: "round",
  } as const;
  return (
    <svg
      viewBox='0 0 36 36'
      aria-hidden='true'
      className='absolute inset-0 size-full -rotate-90'
    >
      <circle
        {...CIRCLE}
        className={loop > 1 ? loopColor(loop - 1) : "stroke-muted"}
      />
      {/* A gap around the arc's ends, since some neighbouring colors are close in contrast. */}
      {loop > 1 && (
        <circle {...arc} strokeWidth={4} className='stroke-background' />
      )}
      {percent > 0 && <circle {...arc} className={loopColor(loop)} />}
    </svg>
  );
};
