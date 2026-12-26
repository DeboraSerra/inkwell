"use client";

import { GoalForm } from "@/components/common/GoalForm";
import { goalPercent } from "@/server/goals/goal.rules";
import type { YearProgress } from "@/types/stats.type";
import { cn } from "cn";
import { useRef } from "react";

const books = (count: number) => `${count} ${count === 1 ? "book" : "books"}`;

// A circle whose edge is 100 units long, so a percentage is a length on it.
const RADIUS = 100 / (2 * Math.PI);
const CIRCLE = { cx: 18, cy: 18, r: RADIUS, fill: "none", strokeWidth: 3 };

const Ring = ({ percent }: Readonly<{ percent: number }>) => (
  <svg
    viewBox='0 0 36 36'
    aria-hidden='true'
    className='absolute inset-0 size-full -rotate-90'
  >
    <circle {...CIRCLE} className='stroke-muted' />
    {percent > 0 && (
      <circle
        {...CIRCLE}
        strokeDasharray={`${percent} 100`}
        strokeLinecap='round'
        className='stroke-chart-2'
      />
    )}
  </svg>
);

// The count, in a ring once there's a goal to fill it; the form to set one
// until then. Changing it is in settings.
export function GoalProgress({
  progress: { year, finished, goal },
}: Readonly<{ progress: YearProgress }>) {
  const count = useRef<HTMLParagraphElement>(null);
  return (
    <div className='flex grow flex-col items-center justify-center gap-3'>
      <div className={cn('relative flex shrink-0 items-center justify-center', goal !== null && 'size-32')}>
        {goal !== null && <Ring percent={goalPercent(finished, goal)} />}
        <p
          ref={count}
          tabIndex={-1}
          className='flex flex-col items-center rounded-md px-1 focus-ring'
        >
          <span className='text-3xl font-semibold'>{finished}</span>
          <span className='text-sm text-muted-foreground'>
            {goal === null
              ? `${finished === 1 ? "book" : "books"} so far`
              : `/ ${goal}`}
          </span>
        </p>
      </div>
      {goal === null ? (
        // The form goes once the goal is saved, so the focus moves to what replaces it.
        <GoalForm
          year={year}
          goal={null}
          onSaved={() => count.current?.focus()}
        />
      ) : (
        <p className='font-medium'>
          {finished < goal
            ? `${books(goal - finished)} to go`
            : "Goal reached!"}
        </p>
      )}
    </div>
  );
}
