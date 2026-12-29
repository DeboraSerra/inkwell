import { linesByPage, nearbyPages } from "@/lib/journal-pages";
import { TBR_VIEWS } from "@/lib/tbr-views";
import { GRAVES_PER_PAGE } from "@/server/graveyard/graveyard.rules";
import { READS_PER_CARD } from "@/server/reading-list/reading-list.rules";
import { isPastYear } from "@/server/notebook/notebook.rules";
import { seriesPages } from "@/server/series/series.rules";
import { MOSAIC_PER_PAGE } from "@/server/stats/mosaic.rules";
import type { Challenge, TropeGenre } from "@/types/challenges.type";
import type { MonthFavorite } from "@/types/favorites.type";
import type { Grave } from "@/types/graveyard.type";
import type { ListedRead } from "@/types/reading-list.type";
import type { JournalPage, TrackerDay } from "@/types/journal.type";
import type { Matrix, YearFavorite } from "@/types/matrix.type";
import type { TrackedSeries } from "@/types/series.type";
import type { AddedYear, FinishedYear, Mosaic, ThenVsNow as Comparison, YearNumbers, YearRecords } from "@/types/stats.type";
import type { TbrYears } from "@/types/tbr.type";
import { BackToList } from "./BackToList";
import { AlphabetChallenge } from "./challenges/alphabet/AlphabetChallenge";
import { BingoChallenge } from "./challenges/bingo/BingoChallenge";
import { PickChallenge } from "./challenges/PickChallenge";
import { TropesChallenge } from "./challenges/tropes/TropesChallenge";
import { Contents } from "./Contents";
import { MonthFavorites } from "./favorites/MonthFavorites";
import { Graveyard } from "./graveyard/Graveyard";
import { ReadingList } from "./reading-list/ReadingList";
import { MatrixPage } from "./matrix/MatrixPage";
import { MosaicKey } from "./mosaic/MosaicKey";
import { MosaicPage } from "./mosaic/MosaicPage";
import { OpenedNotebook } from "./OpenedNotebook";
import { ReadingTracker } from "./reading/ReadingTracker";
import { SeriesTracker } from "./series/SeriesTracker";
import { BooksAdded } from "./statistics/BooksAdded";
import { BooksPerMonth } from "./statistics/BooksPerMonth";
import { NumbersTable } from "./statistics/NumbersTable";
import { RecordNotes } from "./statistics/RecordNotes";
import { ThenVsNow } from "./statistics/ThenVsNow";
import { TbrTracker } from "./tbr/TbrTracker";

const CHALLENGE_PAGES = { ALPHABET: AlphabetChallenge, TROPES: TropesChallenge, BINGO: BingoChallenge };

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
  yearGoal,
  mosaic,
  challenges,
  tropeGenres,
  favorites,
  matrix,
  finishedYears,
  yearNumbers,
  addedYears,
  yearRecords,
  thenVsNow,
  yearFavorites = [],
  graves = [],
  readingList = [],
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
  yearGoal: number | null;
  mosaic?: Mosaic;
  challenges?: Challenge[];
  tropeGenres: TropeGenre[];
  favorites?: MonthFavorite[];
  matrix?: Matrix;
  finishedYears?: FinishedYear[];
  yearNumbers?: YearNumbers;
  addedYears?: AddedYear[];
  yearRecords?: YearRecords;
  thenVsNow?: Comparison;
  yearFavorites?: YearFavorite[];
  graves?: Grave[];
  readingList?: ListedRead[];
  isWide: boolean;
}>) => {
  const isPast = isPastYear(year);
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
        isPast={isPast}
      />
    );
  }
  if (page.section.slug === "reading-tracker" && readingDays) {
    return <ReadingTracker year={year} days={readingDays} goal={dailyGoal} />;
  }
  if (page.section.slug === "mosaic" && mosaic) {
    if (page.number === 1) return <MosaicKey genres={mosaic.genres} />;
    const squares =
      linesByPage(mosaic.squares, MOSAIC_PER_PAGE)[page.number - 2] ?? [];
    return (
      <MosaicPage
        year={year}
        squares={squares}
        before={(page.number - 2) * MOSAIC_PER_PAGE}
        finished={mosaic.squares.length}
        goal={yearGoal}
      />
    );
  }
  if (page.section.slug === "challenges" && challenges) {
    const challenge = challenges.at(page.number - 2);
    if (page.number === 1 || !challenge) {
      return <PickChallenge year={year} challenges={challenges} tropeGenres={tropeGenres} isPast={isPast} />;
    }
    const Page = CHALLENGE_PAGES[challenge.kind];
    return <Page year={year} challenge={challenge} isPast={isPast} />;
  }
  if (page.section.slug === "favorites" && favorites) {
    return <MonthFavorites year={year} favorites={favorites} matrix={matrix} />;
  }
  if (page.section.slug === "statistics" && finishedYears && yearNumbers && addedYears && yearRecords && thenVsNow) {
    if (page.number === 1) return <Contents pages={pages} of={page.section.slug} />;
    return (
      <>
        {page.number === 2 && <BooksPerMonth year={year} finished={finishedYears} />}
        {page.number === 3 && <NumbersTable year={year} numbers={yearNumbers} />}
        {page.number === 4 && <BooksAdded year={year} years={addedYears} />}
        {page.number === 5 && <RecordNotes year={year} records={yearRecords} />}
        {page.number === 6 && <ThenVsNow year={year} compared={thenVsNow} favorites={yearFavorites} />}
        <BackToList year={year} slug={page.section.slug}>
          All statistics
        </BackToList>
      </>
    );
  }
  if (page.section.slug === "reading-list") {
    return <ReadingList year={year} reads={linesByPage(readingList, READS_PER_CARD)[page.number - 1] ?? []} card={page.number} total={readingList.length} />;
  }
  if (page.section.slug === "graveyard") {
    return <Graveyard year={year} graves={linesByPage(graves, GRAVES_PER_PAGE)[page.number - 1] ?? []} />;
  }
  if (page.section.slug === "matrix" && matrix) {
    return <MatrixPage year={year} matrix={matrix} isPast={isPast} />;
  }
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
  yearGoal = null,
  mosaic,
  challenges,
  tropeGenres = [],
  favorites,
  matrix,
  finishedYears,
  yearNumbers,
  addedYears,
  yearRecords,
  thenVsNow,
  yearFavorites = [],
  graves = [],
  readingList = [],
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
  // In books, when the year has one.
  yearGoal?: number | null;
  mosaic?: Mosaic;
  challenges?: Challenge[];
  // Those a tropes card can be of.
  tropeGenres?: TropeGenre[];
  favorites?: MonthFavorite[];
  matrix?: Matrix;
  finishedYears?: FinishedYear[];
  yearNumbers?: YearNumbers;
  addedYears?: AddedYear[];
  yearRecords?: YearRecords;
  thenVsNow?: Comparison;
  yearFavorites?: YearFavorite[];
  graves?: Grave[];
  readingList?: ListedRead[];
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
        yearGoal={yearGoal}
        mosaic={mosaic}
        challenges={challenges}
        tropeGenres={tropeGenres}
        favorites={favorites}
        matrix={matrix}
        finishedYears={finishedYears}
        yearNumbers={yearNumbers}
        addedYears={addedYears}
        yearRecords={yearRecords}
        thenVsNow={thenVsNow}
        yearFavorites={yearFavorites}
        graves={graves}
        readingList={readingList}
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
