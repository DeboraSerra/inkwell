"use client";

import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { useToday } from "@/hooks/useToday";
import { dotDelays } from "@/lib/goal-celebration";
import {
  dayAfterKey,
  dayLabel,
  dayTitle,
  goalText,
  percentText,
} from "@/lib/tracker-days";
import {
  daysInMonth,
  goalMilestone,
  isGoalReached,
  TRACKER_STEPS,
  trackerStep,
} from "@/server/journal/tracker.rules";
import type { TrackerDay } from "@/types/journal.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { Finale } from "../Finale";
import { CountUp } from "./CountUp";

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2026, month)).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  }),
);
const DATES = Array.from({ length: 31 }, (_, index) => index + 1);
// By trackerStep.
const SHADES = [
  "bg-read-1",
  "bg-read-2",
  "bg-read-3",
  "bg-read-4",
  "bg-read-5",
  "bg-read-6",
  "bg-read-7",
  "bg-read-8",
  "bg-read-9",
  "bg-read-10",
];

const pad = (value: number) => String(value).padStart(2, "0");
// A line belongs to one square alone: Safari paints a shared one half over.
const BOX = "border-r border-b border-foreground p-0";

// On a day that reached the daily goal (11e2): a small gold dot in its corner,
// in whole pixels, or it's drawn oval.
// `delay` is when it lights up while the year's goals are celebrated.
const GoalDot = ({ delay }: Readonly<{ delay?: number }>) => (
  <span
    aria-hidden
    style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
    className={cn(
      delay !== undefined &&
        "group-data-[celebration=playing]/tracker:z-10 group-data-[celebration=playing]/tracker:animate-goal-dot motion-safe:group-data-[celebration=waiting]/tracker:opacity-0",
      "absolute top-px right-px size-[max(4px,round(calc(var(--square)*0.2),1px))] rounded-full border border-anzac-300 bg-anzac-300",
    )}
  />
);

const GoalNote = ({
  label,
  value,
}: Readonly<{ label: string; value: ReactNode }>) => (
  <p className='flex flex-col gap-1 whitespace-nowrap'>
    {label}{" "}
    <strong className='text-xl leading-none @max-xs:text-lg @max-xs:leading-none @4xl:text-3xl @4xl:leading-none'>
      {value}
    </strong>
  </p>
);

// How much was read each day of the year (11e1), drawn like the user's paper
// tracker: a column for each month, a square for each day, darker the more was
// read. Hovering or tapping one says how much of each book. Days that don't exist
// are blacked out. With a daily goal, it's above the key, those that reached it
// have a dot, and they're counted under it. The days are one stop for the keyboard,
// moved through with the arrows, so they don't turn the page there. Half a year
// of goals lights the dots up from the bottom, and a month only its own, with
// confetti after them. A year ends in fireworks.
export const ReadingTracker = ({
  year,
  days,
  goal,
}: Readonly<{ year: number; days: TrackerDay[]; goal: number | null }>) => {
  // One popup for all the squares: there can be hundreds.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const [visited, setVisited] = useState<string>();
  const grid = useRef<HTMLTableElement>(null);
  const byDay = new Map(days.map((tracked) => [tracked.day, tracked]));
  const reached = days
    .filter(({ percent }) => isGoalReached(percent, goal))
    .map(({ day }) => day);
  const place = useRef<HTMLDivElement>(null);
  const today = useToday();
  const milestone = goalMilestone(days, goal, year, today);
  const celebration = useCelebration(milestone !== null, place);
  // A month lights up alone, with the others' dots already there.
  const lighting =
    milestone === "month"
      ? reached.filter((day) => day.startsWith(today.slice(0, 7)))
      : reached;
  const delays = dotDelays(milestone ? lighting : []);
  const current = visited && byDay.has(visited) ? visited : days.at(-1)?.day;

  const move = (event: KeyboardEvent) => {
    if (
      !current ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const next = dayAfterKey(days, current, event.key);
    if (!next) return;
    event.preventDefault();
    setVisited(next);
    grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  };

  const square = (month: number, date: number) => {
    if (date > daysInMonth(year, month))
      return (
        <td
          key={month}
          aria-label='No such day'
          className={cn(BOX, "bg-foreground")}
        />
      );
    const tracked = byDay.get(`${year}-${pad(month + 1)}-${pad(date)}`);
    return (
      <td key={month} className={cn(BOX, "relative bg-background")}>
        {tracked && (
          <PopoverTrigger
            handle={popup}
            payload={tracked.day}
            openOnHover
            delay={100}
            data-day={tracked.day}
            tabIndex={tracked.day === current ? 0 : -1}
            onFocus={() => setVisited(tracked.day)}
            aria-label={dayLabel(tracked, goal)}
            className={cn(
              "absolute inset-0 cursor-pointer focus-ring focus-visible:ring-inset",
              SHADES[trackerStep(tracked.percent)],
            )}
          >
            {isGoalReached(tracked.percent, goal) && (
              <GoalDot delay={delays.get(tracked.day)} />
            )}
          </PopoverTrigger>
        )}
      </td>
    );
  };

  return (
    <div
      ref={place}
      data-celebration={celebration}
      className='group/tracker tracker-size flex justify-between gap-2 @max-xs:gap-1.5'
    >
      <table
        ref={grid}
        role={days.length > 0 ? "grid" : undefined}
        aria-label={`Days read in ${year}`}
        onKeyDown={move}
        className='h-[calc(var(--square)*32)] w-[calc(var(--square)*13)] shrink-0 table-fixed border-separate border-spacing-0 border-t border-l border-foreground text-center text-xs leading-none @max-xs:w-[calc(var(--square)*12)] @4xl:text-sm @4xl:leading-none'
      >
        <thead>
          <tr className='h-(--square)'>
            <td className={cn(BOX, "bg-background")} />
            {MONTHS.map((name) => (
              <th
                key={name}
                scope='col'
                aria-label={name}
                className={cn(BOX, "bg-background font-normal")}
              >
                {name[0]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DATES.map((date) => (
            <tr key={date} className='h-(--square)'>
              <th scope='row' className={cn(BOX, "bg-background font-normal")}>
                {date}
              </th>
              {MONTHS.map((_, month) => square(month, date))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className='flex flex-col gap-(--square) text-sm leading-none @max-xs:text-xs @max-xs:leading-none @4xl:text-lg @4xl:leading-none'>
        {goal !== null && <GoalNote label='Daily goal' value={`${goal}%`} />}
        <ul
          aria-label='How much was read'
          className={cn(
            "flex flex-col gap-(--square)",
            goal === null && "mt-(--square)",
          )}
        >
          {TRACKER_STEPS.map((name, step) => (
            <li
              key={name}
              className='flex items-center gap-1.5 whitespace-nowrap @4xl:gap-3'
            >
              <span
                aria-hidden
                className={cn(
                  "size-(--square) border border-foreground",
                  SHADES[step],
                )}
              />
              {name}
            </li>
          ))}
          {goal !== null && (
            <li className='flex items-center gap-1.5 whitespace-nowrap @4xl:gap-3'>
              <span
                aria-hidden
                className='relative size-(--square) border border-foreground bg-read-4'
              >
                <GoalDot />
              </span>
              Goal reached
            </li>
          )}
        </ul>
        {goal !== null && (
          <div className='mt-auto'>
            <GoalNote
              label='Goal reached on'
              value={
                <CountUp
                  days={reached.length}
                  lighting={lighting.length}
                  phase={celebration}
                />
              }
            />
          </div>
        )}
      </div>
      {milestone && celebration === "playing" && (
        <Finale kind={milestone === "year" ? "fireworks" : "confetti"} />
      )}
      <Popover handle={popup}>
        {({ payload }) => {
          const tracked = byDay.get(String(payload));
          return (
            <PopoverContent className='w-64'>
              {tracked && (
                <>
                  <PopoverTitle>{dayTitle(tracked)}</PopoverTitle>
                  <ul className='flex flex-col gap-1'>
                    {tracked.books.map(({ id, title, percent }) => (
                      <li
                        key={id}
                        className='flex justify-between gap-3 not-last:border-b pb-1'
                      >
                        <span className='min-w-0 wrap-anywhere'>{title}</span>
                        <span className='shrink-0 text-muted-foreground'>
                          {percentText(percent)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {goalText(tracked, goal) && (
                    <p className='text-muted-foreground'>
                      {goalText(tracked, goal)}
                    </p>
                  )}
                </>
              )}
            </PopoverContent>
          );
        }}
      </Popover>
    </div>
  );
};
