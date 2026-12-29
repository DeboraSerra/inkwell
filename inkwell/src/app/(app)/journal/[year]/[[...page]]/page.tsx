import { Journal } from "@/components/pages/journal";
import { challengeGroups, challengeName, challengeNumbers, MOST_CHALLENGES } from "@/lib/challenge-kinds";
import {
  journalPages,
  journalPath,
  nearbyPages,
  openPage,
  shownSections,
} from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { getChallenges, getStartedCards, getTropeGenres } from "@/server/challenges/challenge.service";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { getYearGoals } from "@/server/goals/goal.service";
import { graveyardPageCount } from "@/server/graveyard/graveyard.rules";
import { getGraves } from "@/server/graveyard/graveyard.service";
import { getTrackerDays } from "@/server/journal/journal.service";
import { getMatrix, getYearFavorites } from "@/server/matrix/matrix.service";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import { describeJournals, getCoverMessage } from "@/server/notebook/notebook.service";
import { readingListPageCount } from "@/server/reading-list/reading-list.rules";
import { getReadingList } from "@/server/reading-list/reading-list.service";
import { SERIES_PER_YEAR, seriesPages } from "@/server/series/series.rules";
import {
  countUnfinished,
  getTrackedSeries,
} from "@/server/series/series.service";
import { mosaicPageCount } from "@/server/stats/mosaic.rules";
import {
  getFinishedCount,
  getFinishedYears,
  getJournalYears,
  getMosaic,
  getYearNumbers,
  getBooksAdded,
  getThenVsNow,
  getYearRecords,
} from "@/server/stats/stats.service";
import { getTbrYears } from "@/server/tbr/tbr.service";
import type { JournalRouteProps } from "@/types/journal.type";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

// What decides how many pages a year has, read once for the page and its title.
const readYear = cache(async (year: string) => {
  const user = await requireUser();
  const known = (await getJournalYears(user.id)).find(
    (option) => String(option) === year,
  );
  const [series, finished, cards, graves, isWide, journals] = await Promise.all([
    known ? getTrackedSeries(user.id, known) : [],
    known ? getFinishedCount(user.id, known) : 0,
    known ? getStartedCards(user.id, known) : [],
    known ? getGraves(user.id, known) : [],
    isNotebookWide(),
    known ? describeJournals(user.id, [known]) : [],
  ]);
  return { user, known, series, finished, cards, graves, isWide, hidden: journals.at(0)?.hidden ?? [] };
});

const open = async (params: JournalRouteProps["params"]) => {
  const { year, page = [] } = await params;
  const { user, known, series, finished, cards, graves, isWide, hidden } = await readYear(year);
  const seriesCount = seriesPages(series, isWide).length;
  const seriesPage =
    page.length === 2 && page[0] === "series" ? Number(page[1]) : 0;
  // Each challenge started has a page of its own, with its name.
  const sections = shownSections().filter(({ slug }) => !hidden.includes(slug)).map((section) =>
    section.slug === "challenges"
      ? { ...section, more: cards.map(challengeName), moreNumbers: challengeNumbers(cards), moreTitles: challengeGroups(cards) }
      : section,
  );
  const challengeNumber =
    page.length === 2 && page[0] === "challenges" ? Number(page[1]) : 0;
  const pages = journalPages(Number(year), sections, {
    series: seriesCount,
    mosaic: mosaicPageCount(finished),
    graveyard: graveyardPageCount(graves.length),
    "reading-list": readingListPageCount(finished),
  });
  return {
    user,
    known,
    series,
    seriesCount,
    graves,
    isWide,
    year,
    pages,
    // One left behind when its only series was removed, or that only a smaller
    // screen has.
    isPastSeries: seriesPage > seriesCount && seriesPage <= SERIES_PER_YEAR,
    // The page of a challenge that was removed.
    isPastChallenge:
      challengeNumber > cards.length + 1 &&
      challengeNumber <= MOST_CHALLENGES,
    // A section this past year never used.
    isHidden: hidden.includes(page[0]),
    opened: openPage(pages, ["/journal", year, ...page].join("/")),
  };
};

// The matrix is made of the books of the month, and changing one of those says what it
// does to the matrix, so they come together.
const readMonths = async (userId: string, year: number) => {
  const favorites = await getMonthFavorites(userId, year);
  return { favorites, matrix: await getMatrix(userId, favorites) };
};

export async function generateMetadata({
  params,
}: JournalRouteProps): Promise<Metadata> {
  const { year, opened } = await open(params);
  return {
    title: opened
      ? `${opened.page.title} · Journal ${year} · Inkwell`
      : "Journal · Inkwell",
  };
}

export default async function JournalPageRoute({ params }: JournalRouteProps) {
  const {
    user,
    known,
    series,
    seriesCount,
    graves,
    isWide,
    pages,
    opened,
    isPastSeries,
    isPastChallenge,
    isHidden,
  } = await open(params);
  if (known && isHidden) redirect(journalPath(known, "contents"));
  if (known && isPastSeries)
    redirect(journalPath(known, "series", seriesCount));
  if (known && isPastChallenge) redirect(journalPath(known, "challenges"));
  if (!known || !opened) notFound();
  const { path } = opened.page;
  // Only what the pages that come with this one need.
  const nearby = nearbyPages(pages, path);
  const hasReadingTracker = nearby.some(
    ({ section }) => section?.slug === "reading-tracker",
  );
  const hasMosaic = nearby.some(({ section }) => section?.slug === "mosaic");
  const [
    coverMessage,
    tbr,
    unfinishedSeries,
    readingDays,
    goals,
    mosaic,
    challenges,
    tropeGenres,
    months,
    finishedYears,
    yearNumbers,
    addedYears,
    yearRecords,
    thenVsNow,
    yearFavorites,
    readingList,
  ] = await Promise.all([
      nearby.some(({ isCover }) => isCover)
        ? getCoverMessage(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "tbr")
        ? getTbrYears(user.id, known)
        : undefined,
      series.length === 0 &&
      nearby.some(({ section }) => section?.slug === "series")
        ? countUnfinished(user.id, known)
        : undefined,
      hasReadingTracker ? getTrackerDays(user.id, known) : undefined,
      hasReadingTracker || hasMosaic
        ? getYearGoals(user.id, known)
        : undefined,
      hasMosaic ? getMosaic(user.id, known) : undefined,
      nearby.some(({ section }) => section?.slug === "challenges")
        ? getChallenges(user.id, known)
        : undefined,
      nearby.some(({ section, number }) => section?.slug === "challenges" && number === 1)
        ? getTropeGenres(user.id)
        : undefined,
      nearby.some(({ section }) => section?.slug === "favorites" || section?.slug === "matrix")
        ? readMonths(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getFinishedYears(user.id)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getYearNumbers(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getBooksAdded(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getYearRecords(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getThenVsNow(user.id, known)
        : undefined,
      nearby.some(({ section }) => section?.slug === "statistics")
        ? getYearFavorites(user.id, [known - 1, known])
        : undefined,
      nearby.some(({ section }) => section?.slug === "reading-list")
        ? getReadingList(user.id, known)
        : undefined,
    ]);
  return (
    <Journal
      year={known}
      pages={pages}
      path={path}
      coverMessage={coverMessage}
      tbr={tbr}
      series={series}
      unfinishedSeries={unfinishedSeries}
      readingDays={readingDays}
      dailyGoal={goals?.day}
      yearGoal={goals?.year}
      mosaic={mosaic}
      challenges={challenges}
      tropeGenres={tropeGenres}
      favorites={months?.favorites}
      matrix={months?.matrix}
      finishedYears={finishedYears}
      yearNumbers={yearNumbers}
      addedYears={addedYears}
      yearRecords={yearRecords}
      thenVsNow={thenVsNow}
      yearFavorites={yearFavorites}
      graves={graves}
      readingList={readingList}
      isWide={isWide}
    />
  );
}
