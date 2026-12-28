import { nearbyPages } from "@/lib/journal-pages";
import { TBR_VIEWS } from "@/lib/tbr-views";
import { seriesPages } from "@/server/series/series.rules";
import type { JournalPage, TrackerDay } from "@/types/journal.type";
import type { TrackedSeries } from "@/types/series.type";
import type { TbrYears } from "@/types/tbr.type";
import { Contents } from "./Contents";
import { OpenedNotebook } from "./OpenedNotebook";
import { MosaicKey } from "./mosaic/MosaicKey";
import { ReadingTracker } from "./reading/ReadingTracker";
import { SeriesTracker } from "./series/SeriesTracker";
import { TbrTracker } from "./tbr/TbrTracker";

// What's written on a page.
const PageContent = ({
  year,
  pages,
  page,
  tbr,
  series,
  unfinishedSeries,
  readingDays,
  dailyGoal,
  mosaicGenres,
  isWide,
}: Readonly<{
  year: number;
  pages: JournalPage[];
  page: JournalPage;
  tbr?: TbrYears;
  series: TrackedSeries[];
  unfinishedSeries: number;
  readingDays?: TrackerDay[];
  dailyGoal: number | null;
  mosaicGenres?: string[];
  isWide: boolean;
}>) => {
  if (!page.section) return <Contents pages={pages} />;
  if (page.section.slug === "tbr" && tbr) {
    return <TbrTracker tbr={tbr[TBR_VIEWS[page.number - 1]]} />;
  }
  if (page.section.slug === "series") {
    const list = seriesPages(series, isWide);
    return (
      <SeriesTracker
        year={year}
        page={page.number}
        series={list[page.number - 1] ?? []}
        isLast={page.number === list.length}
        unfinished={unfinishedSeries}
      />
    );
  }
  if (page.section.slug === "reading-tracker" && readingDays) {
    return <ReadingTracker year={year} days={readingDays} goal={dailyGoal} />;
  }
  if (page.section.slug === "mosaic" && mosaicGenres)
    return <MosaicKey genres={mosaicGenres} />;
  return <p className='text-center'>This page is still to be written.</p>;
};

// A year's notebook, open on a page, with what's on that page and on those
// nearby. The contents always come too: they set the notebook's height.
export const Journal = ({
  year,
  pages,
  path,
  coverMessage,
  tbr,
  series = [],
  unfinishedSeries = 0,
  readingDays,
  dailyGoal = null,
  mosaicGenres,
  isWide = false,
}: Readonly<{
  year: number;
  pages: JournalPage[];
  path: string;
  coverMessage?: string | null;
  tbr?: TbrYears;
  series?: TrackedSeries[];
  // The year before's, which an empty tracker offers to take.
  unfinishedSeries?: number;
  readingDays?: TrackerDay[];
  // A percentage, when the year has one.
  dailyGoal?: number | null;
  // Those with a color of their own.
  mosaicGenres?: string[];
  isWide?: boolean;
}>) => {
  const nearby = nearbyPages(pages, path);
  const inside = pages.filter(
    (page) => !page.isCover && (!page.section || nearby.includes(page)),
  );
  const contents = Object.fromEntries(
    inside.map((page) => [
      page.path,
      <PageContent
        key={page.path}
        year={year}
        pages={pages}
        page={page}
        tbr={tbr}
        series={series}
        unfinishedSeries={unfinishedSeries}
        readingDays={readingDays}
        dailyGoal={dailyGoal}
        mosaicGenres={mosaicGenres}
        isWide={isWide}
      />,
    ]),
  );
  return (
    <OpenedNotebook
      notebook={{ year, pages, path, contents, coverMessage, isWide }}
    />
  );
};
