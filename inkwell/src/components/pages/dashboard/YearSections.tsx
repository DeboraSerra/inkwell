import { Suspense } from "react";
import { BooksByAuthor, BooksByAuthorSkeleton } from "./BooksByAuthor";
import { BooksByFormat, BooksByFormatSkeleton } from "./BooksByFormat";
import { BooksByGenre, BooksByGenreSkeleton } from "./BooksByGenre";
import { BooksByMonth, BooksByMonthSkeleton } from "./BooksByMonth";
import { ReadingCalendar, ReadingCalendarSkeleton } from "./ReadingCalendar";
import { YearGoal, YearGoalSkeleton } from "./YearGoal";

// Each section's place in the grid, which its skeleton holds while it loads.
const GOAL = "col-span-12 @3xl:col-span-5";
// On the right, as tall as the two charts beside it, one over the other. It comes
// first in one column, so the grid is dense for them to fill the space before it.
// By the dashboard's own width, since the sidebar takes a lot of a tablet's or of
// a phone's held sideways.
const CALENDAR = "col-span-12 @3xl:col-span-7 @3xl:col-start-6 @3xl:row-span-2";
const MONTHS = "col-span-12 @3xl:col-span-5";
const FORMATS = "col-span-12 @3xl:col-span-5";
const GENRES = "col-span-12 @3xl:col-span-6";
const AUTHORS = "col-span-12 @3xl:col-span-6";

// The dashboard's sections that show one year. Each streams in on its own, so a
// slow query doesn't hold up the rest.
export const YearSections = ({ year }: Readonly<{ year: number }>) => (
  <>
    <Suspense fallback={<YearGoalSkeleton year={year} className={GOAL} />}>
      <YearGoal year={year} className={GOAL} />
    </Suspense>
    <Suspense fallback={<ReadingCalendarSkeleton className={CALENDAR} />}>
      <ReadingCalendar year={year} className={CALENDAR} />
    </Suspense>
    <Suspense fallback={<BooksByMonthSkeleton className={MONTHS} />}>
      <BooksByMonth year={year} className={MONTHS} />
    </Suspense>
    <Suspense fallback={<BooksByFormatSkeleton className={FORMATS} />}>
      <BooksByFormat year={year} className={FORMATS} />
    </Suspense>
    <Suspense fallback={<BooksByGenreSkeleton className={GENRES} />}>
      <BooksByGenre year={year} className={GENRES} />
    </Suspense>
    <Suspense fallback={<BooksByAuthorSkeleton className={AUTHORS} />}>
      <BooksByAuthor year={year} className={AUTHORS} />
    </Suspense>
  </>
);
