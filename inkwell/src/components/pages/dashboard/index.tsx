import { requireUser } from "@/server/auth/auth.guard";
import {
  EXTENSION_GUIDE_COOKIE,
  extensionStoreUrl,
  showsExtensionGuide,
} from "@/server/dashboard/extension-guide.rules";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { BooksByMonth, BooksByMonthSkeleton } from "./BooksByMonth";
import { CurrentlyReading, ReadingNowSkeleton } from "./CurrentlyReading";
import { ExtensionGuide } from "./ExtensionGuide";
import { ReadingCalendar, ReadingCalendarSkeleton } from "./ReadingCalendar";
import { YearGoal, YearGoalSkeleton } from "./YearGoal";

// Each section's place in the grid, which its skeleton holds while it loads.
const READING = "col-span-12 md:col-span-7";
const GOAL = "col-span-12 md:col-span-5";
const CALENDAR = "col-span-12 md:col-span-6";
const MONTHS = "col-span-12 md:col-span-6";

// A Server Component: each section that loads data streams in on its own
// inside Suspense, so a slow query doesn't hold up the rest.
export const Dashboard = async () => {
  const [user, store] = await Promise.all([requireUser(), cookies()]);
  const showExtensionGuide = showsExtensionGuide(
    store.get(EXTENSION_GUIDE_COOKIE)?.value,
  );
  return (
    <div className='flex flex-col gap-4 p-4'>
      <h1 className='text-2xl font-semibold'>
        Welcome{user.name ? `, ${user.name}` : ""}
      </h1>
      <div className='grid grid-cols-12 gap-4 overflow-y-auto'>
        {showExtensionGuide && (
          <div className='col-span-12'>
            <ExtensionGuide
              extensionUrl={extensionStoreUrl(
                process.env.NEXT_PUBLIC_EXTENSION_URL,
              )}
            />
          </div>
        )}
        <Suspense fallback={<ReadingNowSkeleton className={READING} />}>
          <CurrentlyReading className={READING} />
        </Suspense>
        <Suspense fallback={<YearGoalSkeleton className={GOAL} />}>
          <YearGoal className={GOAL} />
        </Suspense>
        <Suspense fallback={<ReadingCalendarSkeleton className={CALENDAR} />}>
          <ReadingCalendar className={CALENDAR} />
        </Suspense>
        <Suspense fallback={<BooksByMonthSkeleton className={MONTHS} />}>
          <BooksByMonth className={MONTHS} />
        </Suspense>
        <div className='col-span-6 border rounded min-h-50'>
          chart 5 - books read by format (ebook, audiobook, physical)
        </div>
        <div className='col-span-6 border rounded min-h-50'>
          chart 6 - genre breakdown of books read
        </div>
        <div className='col-span-6 border rounded min-h-50'>
          chart 7 - author breakdown of books read
        </div>
      </div>
    </div>
  );
};
