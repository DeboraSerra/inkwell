import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { monthDates, openingMonth } from "@/server/stats/stats.rules";
import { getBestStreak, getReadingMonth } from "@/server/stats/stats.service";
import { Zap } from "lucide-react";
import { MonthCalendar } from "./MonthCalendar";

const TITLE = "Reading calendar";

// The year's most days in a row, beside the title; nothing in a year with none.
const BestStreak = ({ days }: Readonly<{ days: number }>) =>
  days > 0 && (
    <p className='flex shrink-0 items-center gap-1 text-sm font-medium'>
      <Zap aria-hidden size={14} className='fill-primary text-primary' />
      <span className='sr-only'>Best streak:</span> {days} {days === 1 ? "day" : "days"}
    </p>
  );

// Chart 3 (Phase 9b3): the covers of the books read on each day of a month, and
// the best streak of the year.
export async function ReadingCalendar({ year, className }: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const today = readerDay(user);
  const [current, streak] = await Promise.all([
    getReadingMonth(user.id, monthDates(openingMonth(year, today))),
    getBestStreak(user.id, year),
  ]);
  return (
    <Frame title={TITLE} className={className} action={<BestStreak days={streak} />}>
      <MonthCalendar current={current} followsToday={year === currentYear(today)} />
    </Frame>
  );
}

export const ReadingCalendarSkeleton = ({ className }: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className} action={<Skeleton className='h-5 w-16' />}>
    <div className='@container flex grow flex-col gap-2' aria-busy='true'>
      <Skeleton className='mx-auto h-7 w-44' />
      <Skeleton className='min-h-90 w-full grow @md:min-h-110' />
    </div>
  </Frame>
);
