import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear, GOAL_TAB_COOKIE, goalKind, goalYears } from "@/server/goals/goal.rules";
import { getRecentProgress, getYearProgress } from "@/server/stats/stats.service";
import { cookies } from "next/headers";
import { GoalProgress } from "./GoalProgress";
import { GoalTabs } from "./GoalTabs";

const titleFor = (year: number, isCurrent: boolean) => (isCurrent ? "Reading goals" : `Books read in ${year}`);

// Chart 1 (Phase 9b1): the books finished in a year against its goal. This year
// has its monthly and daily goals too, in tabs (9b8).
export async function YearGoal({ year, className }: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const today = readerDay(user);
  const isCurrent = year === currentYear(today);
  const [progress, recent, store] = await Promise.all([
    getYearProgress(user.id, year),
    isCurrent ? getRecentProgress(user.id, today) : null,
    cookies(),
  ]);
  if (recent) {
    return (
      <GoalTabs
        title={titleFor(year, isCurrent)}
        className={className}
        progress={progress}
        recent={recent}
        initial={goalKind(store.get(GOAL_TAB_COOKIE)?.value)}
      />
    );
  }
  return (
    <Frame title={titleFor(year, isCurrent)} className={className}>
      <GoalProgress
        kind='year'
        year={year}
        done={progress.finished}
        goal={progress.goals.year}
        isOpen={goalYears(today).includes(year)}
      />
    </Frame>
  );
}

export const YearGoalSkeleton = ({ year, current, className }: Readonly<{ year: number; current: number; className?: string }>) => (
  <Frame
    title={titleFor(year, year === current)}
    className={className}
    action={year === current && <Skeleton className='h-8 w-36 self-center' />}
  >
    <div
      className='flex grow flex-col items-center justify-center gap-3'
      aria-busy='true'
    >
      <Skeleton className='size-32 rounded-full' />
      <Skeleton className='my-0.5 h-5 w-24' />
    </div>
  </Frame>
);
