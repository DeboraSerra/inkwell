"use client";

import { goalLoop } from "@/server/goals/goal.rules";
import type { GoalKind } from "@/types/goals.type";
import { cn } from "cn";
import { useRef } from "react";
import { GoalForm } from "./GoalForm";

const books = (count: number) => `${count} ${count === 1 ? "book" : "books"}`;

// A circle whose edge is 100 units long, so a percentage is a length on it.
const RADIUS = 100 / (2 * Math.PI);
const CIRCLE = { cx: 18, cy: 18, r: RADIUS, fill: "none", strokeWidth: 3 };

// One for each time around the goal, then from the first again.
const LOOP_COLORS = ["stroke-chart-2", "stroke-primary", "stroke-chart-3", "stroke-chart-4", "stroke-chart-5"];

const loopColor = (loop: number) => LOOP_COLORS[(loop - 1) % LOOP_COLORS.length];

const Ring = ({ done, goal }: Readonly<{ done: number; goal: number }>) => {
  const { loop, percent } = goalLoop(done, goal);
  const arc = { ...CIRCLE, strokeDasharray: `${percent} 100`, strokeLinecap: "round" } as const;
  return (
    <svg
      viewBox='0 0 36 36'
      aria-hidden='true'
      className='absolute inset-0 size-full -rotate-90'
    >
      <circle {...CIRCLE} className={loop > 1 ? loopColor(loop - 1) : "stroke-muted"} />
      {/* A gap around the arc's ends, since some neighbouring colors are close in contrast. */}
      {loop > 1 && <circle {...arc} strokeWidth={4} className='stroke-background' />}
      {percent > 0 && <circle {...arc} className={loopColor(loop)} />}
    </svg>
  );
};

const PERIODS: Record<GoalKind, string> = { year: "this year", month: "this month", day: "today" };

function subtitle(kind: GoalKind, done: number, goal: number | null, period: string) {
  if (goal !== null) return kind === "day" ? `/ ${goal}%` : `/ ${goal}`;
  if (kind === "day") return `read ${period}`;
  return `${done === 1 ? "book" : "books"} ${period}`.trim();
}

function remaining(kind: GoalKind, left: number, isOpen: boolean, period: string) {
  if (left <= 0) return "Goal reached!";
  const amount = kind === "day" ? `${left}%` : books(left);
  return isOpen ? `${amount} to go ${period}`.trim() : `${amount} short of the goal`;
}

// The count, in a ring once there's a goal to fill it; the form to set one
// until then, while the year is open for it. Changing it is in settings.
export function GoalProgress({
  kind,
  year,
  done,
  goal,
  isOpen,
  isThisYear = false,
}: Readonly<{
  kind: GoalKind;
  year: number;
  done: number;
  goal: number | null;
  isOpen: boolean;
  isThisYear?: boolean;
}>) {
  const count = useRef<HTMLParagraphElement>(null);
  const period = isThisYear ? PERIODS[kind] : "";
  return (
    <div className='flex grow flex-col items-center justify-center gap-3'>
      <div className={cn("relative flex shrink-0 items-center justify-center", goal !== null && "size-32")}>
        {goal !== null && <Ring done={done} goal={goal} />}
        <p
          ref={count}
          tabIndex={-1}
          className='flex flex-col items-center rounded-md px-1 focus-ring'
        >
          <span className='text-3xl font-semibold'>{kind === "day" ? `${done}%` : done}</span>
          <span className='text-sm text-muted-foreground'>{subtitle(kind, done, goal, period)}</span>
        </p>
      </div>
      {goal !== null && <p className='text-base font-medium'>{remaining(kind, goal - done, isOpen, period)}</p>}
      {goal === null && isOpen && (
        // The form goes once the goal is saved, so the focus moves to what replaces it.
        <GoalForm kind={kind} year={year} onSaved={() => count.current?.focus()} />
      )}
    </div>
  );
}
