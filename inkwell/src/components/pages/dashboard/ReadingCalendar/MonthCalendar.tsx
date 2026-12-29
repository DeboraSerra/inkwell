"use client";

import { Button } from "@/components/ui/button";
import { useToday } from "@/hooks/useToday";
import { loadReadingMonth } from "@/server/stats/stats.controller";
import { monthAfter, monthBefore, monthWeeks } from "@/server/stats/stats.rules";
import type { ReadingMonth } from "@/types/stats.type";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { CalendarDay, OutsideDay } from "./CalendarDay";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const monthLabel = (month: string) =>
  new Date(month).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

// A month at a time, up to this one. `current` is the server's month, sent with
// the page; the others load when they're shown. `followsToday` opens on the
// reader's own month, which can be the one before; another year, on `current`.
export function MonthCalendar({
  current,
  followsToday = true,
}: Readonly<{ current: ReadingMonth; followsToday?: boolean }>) {
  const today = useToday();
  const thisMonth = today.slice(0, 7);
  const [picked, setPicked] = useState<string>();
  const [loaded, setLoaded] = useState<ReadingMonth>();
  const [error, setError] = useState<string>();
  const opening = followsToday ? thisMonth : current.month;
  const month = picked ?? opening;
  // The next year opens past this month.
  const isLast = month >= thisMonth && month >= opening;

  // Runs again when `current` changes too: the page was refreshed after a
  // change, which can be to a day of the month showing.
  useEffect(() => {
    setError(undefined);
    if (month === current.month) return;
    let closed = false;
    const load = async () => {
      const result = await loadReadingMonth(month).catch(() => ({ reading: undefined, error: undefined }));
      if (closed) return;
      if (result.reading) setLoaded(result.reading);
      else setError(result.error ?? "This month couldn't be loaded. Try another, then come back to it.");
    };
    load();
    return () => {
      closed = true;
    };
  }, [month, current]);

  const reading = [current, loaded].find((it) => it?.month === month);
  const booksOn = new Map(reading?.days.map(({ day, books }) => [day, books]));

  return (
    <div className='@container flex grow flex-col gap-2'>
      <div className='flex items-center justify-center gap-2'>
        <Button variant='ghost' size='icon-sm' aria-label='Previous month' onClick={() => setPicked(monthBefore(month))}>
          <ChevronLeft />
        </Button>
        <p aria-live='polite' className='w-36 text-center text-sm font-medium'>
          {monthLabel(month)}
        </p>
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label='Next month'
          disabled={isLast}
          // Reaching this month with it would otherwise drop the focus.
          focusableWhenDisabled
          onClick={() => setPicked(monthAfter(month))}
        >
          <ChevronRight />
        </Button>
      </div>
      {error && (
        <p role='alert' className='text-center text-sm text-destructive'>
          {error}
        </p>
      )}
      <table aria-label={monthLabel(month)} aria-busy={!reading && !error} className='w-full grow table-fixed'>
        <thead>
          <tr>
            {WEEKDAYS.map((name) => (
              <th key={name} scope='col' className='h-5 pb-1 text-xs font-normal text-muted-foreground'>
                <span className='sr-only'>{name}</span>
                <span aria-hidden>{name.slice(0, 2)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td
                  key={day}
                  aria-current={day === today && day.startsWith(month) ? "date" : undefined}
                  // The least height of a day; the weeks share what's left of the frame's.
                  className='relative p-0.5 before:block before:h-16 @md:before:h-20 @xl:before:h-26'
                >
                  {day.startsWith(month) ? (
                    <CalendarDay day={day} books={booksOn.get(day)} today={day === today} />
                  ) : (
                    <OutsideDay day={day} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
