import { requireUser } from "@/server/auth/auth.guard";
import {
  EXTENSION_GUIDE_COOKIE,
  extensionStoreUrl,
  showsExtensionGuide,
} from "@/server/dashboard/extension-guide.rules";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { BooksByAuthor, BooksByAuthorSkeleton } from "./BooksByAuthor";
import { BooksByFormat, BooksByFormatSkeleton } from "./BooksByFormat";
import { BooksByGenre, BooksByGenreSkeleton } from "./BooksByGenre";
import { BooksByMonth, BooksByMonthSkeleton } from "./BooksByMonth";
import { CurrentlyReading, ReadingNowSkeleton } from "./CurrentlyReading";
import { ExtensionGuide } from "./ExtensionGuide";
import { ReadingCalendar, ReadingCalendarSkeleton } from "./ReadingCalendar";
import { YearGoal, YearGoalSkeleton } from "./YearGoal";

// Each section's place in the grid, which its skeleton holds while it loads.
const READING = "col-span-12 md:col-span-7";
const GOAL = "col-span-12 md:col-span-5";
// On the right, as tall as the two charts beside it, one over the other. It comes
// first in one column, so the grid is dense for them to fill the space before it.
// By the dashboard's own width, since the sidebar takes a lot of a tablet's or of
// a phone's held sideways.
const CALENDAR = "col-span-12 @3xl:col-span-7 @3xl:col-start-6 @3xl:row-span-2";
const MONTHS = "col-span-12 @3xl:col-span-5";
const FORMATS = "col-span-12 @3xl:col-span-5";
const GENRES = "col-span-12 @3xl:col-span-6";
const AUTHORS = "col-span-12 @3xl:col-span-6";

// A Server Component: each section that loads data streams in on its own
// inside Suspense, so a slow query doesn't hold up the rest.
export const Dashboard = async () => {
  const [user, store] = await Promise.all([requireUser(), cookies()]);
  const showExtensionGuide = showsExtensionGuide(
    store.get(EXTENSION_GUIDE_COOKIE)?.value,
  );
  return (
    <div className='@container flex flex-col gap-4 p-4'>
      <h1 className='text-2xl font-semibold'>
        Welcome{user.name ? `, ${user.name}` : ""}
      </h1>
      <div className='grid grid-flow-dense grid-cols-12 gap-4 overflow-y-auto'>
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
        <Suspense fallback={<BooksByFormatSkeleton className={FORMATS} />}>
          <BooksByFormat className={FORMATS} />
        </Suspense>
        <Suspense fallback={<BooksByGenreSkeleton className={GENRES} />}>
          <BooksByGenre className={GENRES} />
        </Suspense>
        <Suspense fallback={<BooksByAuthorSkeleton className={AUTHORS} />}>
          <BooksByAuthor className={AUTHORS} />
        </Suspense>
      </div>
    </div>
  );
};
