import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { shelfPath } from "@/server/library/shelf-filters";
import {
  getFirstLogYear,
  getReadingStreak,
  listCurrentlyReading,
} from "@/server/stats/stats.service";
import { cn } from "cn";
import Link from "next/link";
import { ReadingTracker } from "./ReadingTracker";

// A Server Component, so its query doesn't hold up the rest of the dashboard
// (Dashboard wraps it in Suspense, with ReadingNowSkeleton meanwhile).
export async function CurrentlyReading({
  className,
}: Readonly<{ className?: string }>) {
  const user = await requireUser();
  const [{ books, total }, streak, firstYear] = await Promise.all([
    listCurrentlyReading(user.id),
    getReadingStreak(user.id),
    getFirstLogYear(user.id, readerDay(user)),
  ]);

  return (
    <Frame
      title='Currently reading'
      className={className}
      action={
        total > 0 && (
          <Link
            href={shelfPath("reading")}
            className='rounded-sm text-sm underline md:no-underline md:hover:underline underline-offset-4 hover:text-foreground focus-ring'
          >
            See all{total > books.length ? ` ${total}` : ""}
          </Link>
        )
      }
    >
      <ReadingTracker books={books} streak={streak} firstYear={firstYear} />
    </Frame>
  );
}

export const ReadingNowSkeleton = ({
  className,
}: Readonly<{ className?: string }>) => (
  <Frame title='Currently reading' className={className}>
    <div className='flex gap-4' aria-busy='true'>
      <div className='flex grow flex-col items-start gap-3'>
        <div className='flex grow flex-col gap-2'>
          <Skeleton className='my-0.5 h-5 w-28' />
          <div className='flex gap-1'>
            {[0, 1, 2, 3, 4, 5, 6].map((day) => (
              <Skeleton key={day} className='size-4.5 rounded-full' />
            ))}
          </div>
        </div>
        <div className='flex gap-1'>
          <Skeleton className='h-7 w-25' />
          <Skeleton className='size-7' />
        </div>
      </div>
      {/* The first book in the middle and the edge of the next, as the carousel starts. */}
      <div className='flex w-36 min-w-0 justify-center gap-2 overflow-hidden sm:w-48'>
        {["before", "first", "next"].map((place) => (
          <div
            key={place}
            className={cn(
              "flex w-[70%] max-w-20 shrink-0 flex-col gap-1.5 max-[359px]:w-14 sm:w-28 sm:max-w-none",
              place === "before" && "invisible",
            )}
          >
            <div className='p-1'>
              <Skeleton className='aspect-2/3 w-full rounded-sm' />
            </div>
            <Skeleton className='mx-auto h-3.5 w-10' />
          </div>
        ))}
      </div>
    </div>
  </Frame>
);
