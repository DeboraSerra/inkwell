import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { shelfPath } from "@/server/library/shelf-filters";
import { getReadingStreak, listCurrentlyReading } from "@/server/stats/stats.service";
import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";
import { ReadingTracker } from "./ReadingTracker";

const LINK =
  "rounded-sm text-sm underline underline-offset-4 hover:text-foreground focus-ring";

const Frame = ({ children }: Readonly<{ children: ReactNode }>) => (
  <section
    aria-labelledby='reading-now-title'
    className='flex h-full flex-col gap-3 rounded-lg border p-4'
  >
    {children}
  </section>
);

// A Server Component, so its query doesn't hold up the rest of the dashboard
// (Dashboard wraps it in Suspense, with ReadingNowSkeleton meanwhile).
export async function CurrentlyReading() {
  const user = await requireUser();
  const [{ books, total }, streak] = await Promise.all([listCurrentlyReading(user.id), getReadingStreak(user.id)]);

  return (
    <Frame>
      <div className='flex items-baseline justify-between gap-2'>
        <h2 id='reading-now-title' className='text-lg font-semibold'>
          Currently reading
        </h2>
        {total > 0 && (
          <Link href={shelfPath("reading")} className={LINK}>
            See all{total > books.length ? ` ${total}` : ""}
          </Link>
        )}
      </div>
      <ReadingTracker books={books} streak={streak} />
    </Frame>
  );
}

export const ReadingNowSkeleton = () => (
  <Frame>
    <h2 id='reading-now-title' className='text-lg font-semibold'>
      Currently reading
    </h2>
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
            className={cn("flex w-20 shrink-0 flex-col gap-1.5 max-[359px]:w-14 sm:w-28", place === "before" && "invisible")}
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
