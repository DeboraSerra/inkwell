import { ReviewLinksProvider } from "@/components/contexts/ReviewLinksContext";
import { imagePages, linesByPage, nearbyPages, reviewOn } from "@/lib/journal-pages";
import { TBR_VIEWS } from "@/lib/tbr-views";
import { GRAVES_PER_PAGE } from "@/server/graveyard/graveyard.rules";
import { cardOf, READS_PER_CARD } from "@/server/reading-list/reading-list.rules";
import { seriesPages } from "@/server/series/series.rules";
import { MOSAIC_PER_PAGE } from "@/server/stats/mosaic.rules";
import type { JournalData, JournalPage } from "@/types/journal.type";
import { BackToList } from "./BackToList";
import { AlphabetChallenge } from "./challenges/alphabet/AlphabetChallenge";
import { AuthorsChallenge } from "./challenges/authors/AuthorsChallenge";
import { BingoChallenge } from "./challenges/bingo/BingoChallenge";
import { PickChallenge } from "./challenges/PickChallenge";
import { CustomChallenge } from "./challenges/custom/CustomChallenge";
import { GenresChallenge } from "./challenges/genres/GenresChallenge";
import { TropesChallenge } from "./challenges/tropes/TropesChallenge";
import { BooktrisPage } from "./booktris/BooktrisPage";
import { Contents } from "./Contents";
import { MonthFavorites } from "./favorites/MonthFavorites";
import { Graveyard } from "./graveyard/Graveyard";
import { AuthorTracker } from "./authors/AuthorTracker";
import { PublisherTracker } from "./publishers/PublisherTracker";
import { ReadingList } from "./reading-list/ReadingList";
import { ReviewPage } from "./reviews/ReviewPage";
import { ImagePage } from "./images/ImagePage";
import { PageDrawer } from "./images/PageDrawer";
import { GoalsPage } from "./goals/GoalsPage";
import { MatrixPage } from "./matrix/MatrixPage";
import { MosaicKey } from "./mosaic/MosaicKey";
import { MosaicPage } from "./mosaic/MosaicPage";
import { OpenedNotebook } from "./OpenedNotebook";
import { ReadingTracker } from "./reading/ReadingTracker";
import { SeriesTracker } from "./series/SeriesTracker";
import { BooksAdded } from "./statistics/BooksAdded";
import { BooksPerMonth } from "./statistics/BooksPerMonth";
import { MonthCovers } from "./statistics/MonthCovers";
import { NumbersTable } from "./statistics/NumbersTable";
import { RecordNotes } from "./statistics/RecordNotes";
import { ThenVsNow } from "./statistics/ThenVsNow";
import { TbrTracker } from "./tbr/TbrTracker";

const CHALLENGE_PAGES = { ALPHABET: AlphabetChallenge, TROPES: TropesChallenge, BINGO: BingoChallenge, AUTHORS: AuthorsChallenge, GENRES: GenresChallenge, CUSTOM: CustomChallenge };

// What's written on a page. `isReadOnly` leaves out what changes it.
const PageContent = ({
  year,
  pages,
  page,
  isWide,
  isReadOnly = false,
  current,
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
  goals,
  finishedYears,
  finishedMonths,
  yearNumbers,
  addedYears,
  yearRecords,
  thenVsNow,
  yearFavorites = [],
  graves = [],
  readingList = [],
  reviews = [],
  authors = [],
  publishers = [],
}: Readonly<{ year: number; pages: JournalPage[]; page: JournalPage; isWide: boolean; isReadOnly?: boolean } & JournalData>) => {
  const isPast = isReadOnly || year < current;
  if (!page.section) return <Contents pages={pages} />;
  if (page.section.slug === "goals" && goals) {
    return <GoalsPage year={year} reached={goals} canSet={!isPast} hasTracker={pages.some(({ section }) => section?.slug === "reading-tracker")} />;
  }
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
  if (page.section.slug === "booktris" && mosaic) {
    return <BooktrisPage year={year} mosaic={mosaic} />;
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
    // With the matrix out of the journal, there's nothing to say about it.
    const hasMatrix = pages.some(({ section }) => section?.slug === "matrix");
    return <MonthFavorites year={year} favorites={favorites} matrix={hasMatrix ? matrix : undefined} />;
  }
  if (page.section.slug === "statistics" && finishedYears && finishedMonths && yearNumbers && addedYears && yearRecords && thenVsNow) {
    if (page.number === 1) return <Contents pages={pages} of={page.section.slug} />;
    return (
      <>
        {page.number === 2 && <BooksPerMonth year={year} finished={finishedYears} />}
        {page.number === 3 && <MonthCovers months={finishedMonths} undated={finishedYears.find((one) => one.year === year)?.undated ?? 0} />}
        {page.number === 4 && <NumbersTable year={year} numbers={yearNumbers} />}
        {page.number === 5 && <BooksAdded year={year} years={addedYears} />}
        {page.number === 6 && <RecordNotes year={year} current={current} records={yearRecords} />}
        {page.number === 7 && <ThenVsNow year={year} current={current} compared={thenVsNow} favorites={yearFavorites} />}
        <BackToList year={year} slug={page.section.slug}>
          All statistics
        </BackToList>
      </>
    );
  }
  if (page.section.slug === "reading-list") {
    const hasReviews = pages.some(({ section }) => section?.slug === "reviews");
    return <ReadingList year={year} current={current} reads={linesByPage(readingList, READS_PER_CARD)[page.number - 1] ?? []} card={page.number} total={readingList.length} hasReviews={hasReviews} />;
  }
  if (page.section.slug === "authors") {
    return <AuthorTracker year={year} current={current} rows={authors} />;
  }
  if (page.section.slug === "publishers") {
    return <PublisherTracker year={year} current={current} rows={publishers} />;
  }
  if (page.section.slug === "graveyard") {
    return <Graveyard year={year} graves={linesByPage(graves, GRAVES_PER_PAGE)[page.number - 1] ?? []} />;
  }
  if (page.section.slug === "matrix" && matrix) {
    return <MatrixPage year={year} matrix={matrix} isPast={isPast} />;
  }
  if (page.section.slug === "reviews") {
    return (
      <>
        <ReviewPage year={year} current={current} review={reviews.find(({ id }) => id === reviewOn(page)?.id)} />
        {pages.some(({ section }) => section?.slug === "reading-list") && (
          <BackToList year={year} slug='reading-list' number={cardOf(page.number)}>
            Reading list
          </BackToList>
        )}
      </>
    );
  }
  return <p className='text-center'>This page is still to be written.</p>;
};

// A year's notebook, open on a page, with what's on that page and on those
// nearby. The contents always come too: they set the notebook's height.
export const Journal = ({
  year,
  pages,
  path,
  isWide = false,
  ...data
}: Readonly<{ year: number; pages: JournalPage[]; path: string; isWide?: boolean } & JournalData>) => {
  const nearby = nearbyPages(pages, path);
  const inside = pages.filter(
    (page) => !page.isCover && (!page.section || nearby.includes(page)),
  );
  const hasReviews = pages.some(({ section }) => section?.slug === "reviews");
  const contents = Object.fromEntries(
    inside.map((page) => [
      page.path,
      <ReviewLinksProvider key={page.path} year={hasReviews ? year : null}>
        <PageContent year={year} pages={pages} page={page} isWide={isWide} {...data} />
      </ReviewLinksProvider>,
    ]),
  );
  return (
    <OpenedNotebook
      notebook={{ year, pages, path, contents, coverMessage: data.coverMessage, isWide }}
    />
  );
};

// Every page of a year's notebook that can be saved as an image (F10), one under the other,
// as a notebook with one page has them.
export const JournalImages = ({
  year,
  pages,
  ...data
}: Readonly<{ year: number; pages: JournalPage[] } & JournalData>) => (
  <PageDrawer>
    {imagePages(pages).map((page) => (
      <ImagePage key={page.path} year={year} page={page} coverMessage={data.coverMessage}>
        {!page.isCover && <PageContent year={year} pages={pages} page={page} isWide={false} isReadOnly {...data} />}
      </ImagePage>
    ))}
  </PageDrawer>
);
