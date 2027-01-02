import { dashboardLayout } from "@/lib/dashboard-layout";
import type { DashboardSection } from "@/types/dashboard.type";
import { cn } from "cn";
import { type ComponentType, Suspense } from "react";
import { BooksByAuthor, BooksByAuthorSkeleton } from "./BooksByAuthor";
import { BooksByFormat, BooksByFormatSkeleton } from "./BooksByFormat";
import { BooksByGenre, BooksByGenreSkeleton } from "./BooksByGenre";
import { BooksByMonth, BooksByMonthSkeleton } from "./BooksByMonth";
import { Challenges, ChallengesSkeleton } from "./Challenges";
import { ReadingCalendar, ReadingCalendarSkeleton } from "./ReadingCalendar";
import { TotalPages, TotalPagesSkeleton } from "./TotalPages";
import { YearGoal, YearGoalSkeleton } from "./YearGoal";

const COMPONENTS: Record<
  DashboardSection,
  {
    Shown: ComponentType<{ year: number; className?: string }>;
    Loading: ComponentType<{
      year: number;
      current: number;
      className?: string;
    }>;
  }
> = {
  challenges: { Shown: Challenges, Loading: ChallengesSkeleton },
  goals: { Shown: YearGoal, Loading: YearGoalSkeleton },
  pages: { Shown: TotalPages, Loading: TotalPagesSkeleton },
  calendar: { Shown: ReadingCalendar, Loading: ReadingCalendarSkeleton },
  months: { Shown: BooksByMonth, Loading: BooksByMonthSkeleton },
  formats: { Shown: BooksByFormat, Loading: BooksByFormatSkeleton },
  genres: { Shown: BooksByGenre, Loading: BooksByGenreSkeleton },
  authors: { Shown: BooksByAuthor, Loading: BooksByAuthorSkeleton },
};

const COLUMN = "flex flex-col gap-4 col-span-12";

// The dashboard's sections that show one year, only those the reader shows
// (10e): a hidden one isn't loaded. Each streams in on its own, so a slow query
// doesn't hold up the rest, and its skeleton holds its place while it loads. `current` is
// the year it is for the reader.
export const YearSections = ({
  year,
  current,
  sections,
}: Readonly<{
  year: number;
  current: number;
  sections: DashboardSection[];
}>) => {
  const { beside, under, right, left, rest } = dashboardLayout(sections);
  const show = (section: DashboardSection, className: string) => {
    const { Shown, Loading } = COMPONENTS[section];
    return (
      <Suspense
        key={section}
        fallback={
          <Loading year={year} current={current} className={className} />
        }
      >
        <Shown year={year} className={className} />
      </Suspense>
    );
  };
  // Both columns end together: every section but the pages takes what's left.
  const column = (shown: DashboardSection[], place: string) =>
    shown.length > 0 && (
      <div className={cn(COLUMN, place)}>
        {shown.map((section) =>
          show(section, section === "pages" ? "h-auto" : "h-auto grow"),
        )}
      </div>
    );
  // By the dashboard's own width, since the sidebar takes a lot of a tablet's or
  // of a phone's held sideways. The right column comes first in one column, so
  // the grid is dense for the left one to fill the space before it.
  return (
    <>
      {beside && show(beside, "col-span-12 @3xl:col-span-5")}
      {under && show(under, "col-span-12")}
      {column(right, left.length > 0 ? "@3xl:col-span-7 @3xl:col-start-6" : "")}
      {column(left, right.length > 0 ? "@3xl:col-span-5" : "")}
      {rest.map(({ section, isWide }) =>
        show(section, isWide ? "col-span-12" : "col-span-12 @3xl:col-span-6"),
      )}
    </>
  );
};
