"use client";

import { useToday } from "@/hooks/useToday";
import { counted, yearGoalText } from "@/lib/goals-text";
import { journalPath } from "@/lib/journal-pages";
import { daysInMonth } from "@/server/journal/tracker.rules";
import type { GoalsReached } from "@/types/goals.type";
import { cn } from "cn";
import { Flame, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GoalMonths } from "./GoalMonths";

const LINK = "rounded-sm underline underline-offset-4 focus-ring";

// A goal's name, what it is, and how it went. One that isn't set only says so.
const Goal = ({
  name,
  target,
  canSet,
  isTall = false,
  children,
}: Readonly<{ name: string; target: string | null; canSet: boolean; isTall?: boolean; children: ReactNode }>) => (
  <section className={cn("flex flex-col gap-1", isTall && target && "min-h-0 flex-1")}>
    <div className='flex items-baseline justify-between gap-2 leading-none'>
      <p className='text-xl leading-6 font-bold @4xl:text-2xl @4xl:leading-7'>
        {name}
      </p>
      {target && <p className='text-lg leading-6 @4xl:text-xl'>{target}</p>}
    </div>
    {target ? (
      children
    ) : (
      <p className='text-lg leading-6'>
        Not set.{" "}
        {canSet && (
          <Link href='/settings?tab=dashboard' className={LINK}>
            Choose one
          </Link>
        )}
      </p>
    )}
  </section>
);

// A year's three goals (F40): how far the year's went, the months that reached the monthly one,
// and on how many days of each month the daily one was. Under them, the most days in a row.
// Goals are set elsewhere. `canSet` leads there, while the year is open for them.
export const GoalsPage = ({
  year,
  reached: { goals, finished, monthBooks, monthDays, bestStreak },
  canSet,
  hasTracker,
}: Readonly<{ year: number; reached: GoalsReached; canSet: boolean; hasTracker: boolean }>) => {
  const today = useToday();
  const current = Number(today.slice(0, 4));
  let firstToCome = year < current ? 12 : 0;
  if (year === current) firstToCome = Number(today.slice(5, 7));
  const { year: yearly, month: monthly, day: daily } = goals;
  const isMonthReached = (count: number) => monthly !== null && count >= monthly;
  const months = monthBooks.filter(isMonthReached).length;
  const days = monthDays.reduce((sum, count) => sum + count, 0);
  return (
    <div className='flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-3 @4xl:h-[calc(28rem+var(--page-extra))] @4xl:gap-4'>
      <Goal name='Yearly goal' target={yearly === null ? null : counted(yearly, "book")} canSet={canSet}>
        {yearly !== null && (
          <>
            <div className='relative flex h-9 items-center justify-center overflow-hidden rounded-[255px_15px_225px_15px/15px_225px_15px_255px] border-2 border-foreground bg-background @4xl:h-11'>
              <span
                aria-hidden
                style={{ width: `${Math.min(finished / yearly, 1) * 100}%` }}
                className={cn("absolute inset-y-0 left-0", finished >= yearly ? "bg-anzac-300" : "bg-anzac-200")}
              />
              <p className='relative text-xl leading-none font-bold @4xl:text-2xl @4xl:leading-none'>{finished.toLocaleString("en-US")} finished</p>
            </div>
            <p className='flex items-center gap-1.5 text-lg leading-6'>
              {finished >= yearly && <Star aria-hidden className='size-4 fill-anzac-300' />}
              {yearGoalText(finished, yearly, year < current)}
            </p>
          </>
        )}
      </Goal>
      <Goal name='Monthly goal' target={monthly === null ? null : counted(monthly, "book")} canSet={canSet} isTall>
        {monthly !== null && (
          <>
            <GoalMonths
              title='Books finished each month'
              counts={monthBooks}
              fullAt={() => monthly}
              isStarred={isMonthReached}
              describe={(count) => `${counted(count, "book")}${isMonthReached(count) ? ", goal reached" : ""}`}
              firstToCome={firstToCome}
            />
            <p className='text-lg leading-6'>Reached in {counted(months, "month")}</p>
          </>
        )}
      </Goal>
      <Goal name='Daily goal' target={daily === null ? null : `${daily}% of a book`} canSet={canSet} isTall>
        {daily !== null && (
          <>
            <GoalMonths
              title='Days the goal was reached each month'
              counts={monthDays}
              fullAt={(month) => daysInMonth(year, month)}
              // Only for every day of it.
              isStarred={(count, month) => count >= daysInMonth(year, month)}
              describe={(count) => counted(count, "day")}
              firstToCome={firstToCome}
            />
            <p className='flex justify-between gap-2 text-lg leading-6'>
              Reached on {counted(days, "day")}
              {hasTracker && (
                <Link href={journalPath(year, "reading-tracker")} scroll={false} className={LINK}>
                  See the days
                </Link>
              )}
            </p>
          </>
        )}
      </Goal>
      <p className='mt-auto flex items-center justify-center gap-1.5 border-t border-dashed border-muted-foreground pt-2 text-xl leading-6 @4xl:text-2xl @4xl:leading-7'>
        <Flame aria-hidden className='size-5 fill-anzac-300' />
        {bestStreak > 0 ? (
          <>
            Best streak: <strong>{counted(bestStreak, "day")}</strong>
          </>
        ) : (
          "No reading streak yet"
        )}
      </p>
    </div>
  );
};
