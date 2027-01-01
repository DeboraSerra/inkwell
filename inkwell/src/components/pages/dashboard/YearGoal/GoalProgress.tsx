"use client";

import type { GoalKind } from "@/types/goals.type";
import { cn } from "cn";
import { useRef } from "react";
import { Ring } from "../Ring";
import { GoalForm } from "./GoalForm";

const books = (count: number) => `${count} ${count === 1 ? "book" : "books"}`;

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
