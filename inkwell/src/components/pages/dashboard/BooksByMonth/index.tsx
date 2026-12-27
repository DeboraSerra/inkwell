import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { getFinishedByMonth } from "@/server/stats/stats.service";
import { MonthBar } from "./MonthBar";

const TITLE = "Books finished by month";
// The fewest books a full bar stands for, so one book alone doesn't fill it.
const MIN_SCALE = 5;

// Chart 4 (Phase 9b4), after Fable's: a bar for each month of a year, with
// the covers of the books finished in it.
export async function BooksByMonth({ year, className }: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const months = await getFinishedByMonth(user.id, year);
  const scale = Math.max(MIN_SCALE, ...months.map(({ books }) => books.length));
  return (
    <Frame title={TITLE} className={className}>
      <ol className='flex flex-col gap-1'>
        {months.map(({ month, books }) => (
          <MonthBar key={month} month={month} books={books} scale={scale} />
        ))}
      </ol>
    </Frame>
  );
}

export const BooksByMonthSkeleton = ({ className }: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <Skeleton aria-busy='true' className='h-119 w-full' />
  </Frame>
);
