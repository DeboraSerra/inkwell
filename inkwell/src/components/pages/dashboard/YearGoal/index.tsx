import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { getYearProgress } from "@/server/stats/stats.service";
import { GoalProgress } from "./GoalProgress";

// Chart 1 (Phase 9b1): the books finished this year against the year's goal.
export async function YearGoal({ className }: Readonly<{ className?: string }>) {
  const user = await requireUser();
  const progress = await getYearProgress(user.id);
  return (
    <Frame title={`Books read in ${progress.year}`} className={className}>
      <GoalProgress progress={progress} />
    </Frame>
  );
}

export const YearGoalSkeleton = ({ className }: Readonly<{ className?: string }>) => (
  <Frame title='Books read this year' className={className}>
    <div
      className='flex grow flex-col items-center justify-center gap-3'
      aria-busy='true'
    >
      <Skeleton className='size-32 rounded-full' />
      <Skeleton className='my-0.5 h-5 w-24' />
    </div>
  </Frame>
);
