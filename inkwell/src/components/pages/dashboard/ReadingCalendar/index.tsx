import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { dayText, monthDates } from "@/server/stats/stats.rules";
import { getReadingMonth } from "@/server/stats/stats.service";
import { MonthCalendar } from "./MonthCalendar";

const TITLE = "Reading calendar";

// Chart 3 (Phase 9b3): the covers of the books read on each day of a month.
export async function ReadingCalendar({ className }: Readonly<{ className?: string }>) {
  const user = await requireUser();
  const current = await getReadingMonth(user.id, monthDates(dayText(new Date()).slice(0, 7)));
  return (
    <Frame title={TITLE} className={className}>
      <MonthCalendar current={current} />
    </Frame>
  );
}

export const ReadingCalendarSkeleton = ({ className }: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <div className='@container flex grow flex-col gap-2' aria-busy='true'>
      <Skeleton className='mx-auto h-7 w-44' />
      <Skeleton className='min-h-90 w-full grow @md:min-h-110' />
    </div>
  </Frame>
);
