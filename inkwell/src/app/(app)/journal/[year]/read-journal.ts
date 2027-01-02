import "server-only";
import { challengeGroups, challengeName, challengeNumbers } from "@/lib/challenge-kinds";
import { journalPages, reviewOn, shownSections } from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { getChallenges, getStartedCards, getTropeGenres } from "@/server/challenges/challenge.service";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { currentYear } from "@/server/goals/goal.rules";
import { getGoalsReached } from "@/server/goals/goals-reached.service";
import { getYearGoals } from "@/server/goals/goal.service";
import { graveyardPageCount } from "@/server/graveyard/graveyard.rules";
import { getGraves } from "@/server/graveyard/graveyard.service";
import { getTrackerDays } from "@/server/journal/journal.service";
import { getMatrix, getYearFavorites } from "@/server/matrix/matrix.service";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import { describeJournals, getCoverMessage } from "@/server/notebook/notebook.service";
import { getAuthors } from "@/server/authors/authors.service";
import { getPublishers } from "@/server/publishers/publishers.service";
import { readingListPageCount } from "@/server/reading-list/reading-list.rules";
import { getReadingList } from "@/server/reading-list/reading-list.service";
import { getReviews, listReviewPages } from "@/server/reviews/reviews.service";
import { seriesPages } from "@/server/series/series.rules";
import { countUnfinished, getTrackedSeries } from "@/server/series/series.service";
import { mosaicPageCount } from "@/server/stats/mosaic.rules";
import {
  getBooksAdded,
  getFinishedByMonth,
  getFinishedCount,
  getFinishedYears,
  getJournalYears,
  getMosaic,
  getThenVsNow,
  getYearNumbers,
  getYearRecords,
} from "@/server/stats/stats.service";
import { getTbrYears } from "@/server/tbr/tbr.service";
import type { JournalData, JournalPage } from "@/types/journal.type";
import { cache } from "react";

// What decides how many pages a year has, read once for the page and its title.
const readYear = cache(async (year: string) => {
  const user = await requireUser();
  const today = readerDay(user);
  const known = (await getJournalYears(user.id, today)).find(
    (option) => String(option) === year,
  );
  const [series, finished, cards, graves, reviews, isWide, journals] = await Promise.all([
    known ? getTrackedSeries(user.id, known) : [],
    known ? getFinishedCount(user.id, known) : 0,
    known ? getStartedCards(user.id, known) : [],
    known ? getGraves(user.id, known, today) : [],
    known ? listReviewPages(user.id, known) : [],
    isNotebookWide(),
    known ? describeJournals(user.id, [known], today) : [],
  ]);
  return { user, today, known, series, finished, cards, graves, reviews, isWide, hidden: journals.at(0)?.hidden ?? [] };
});

// A signed-in reader's year and its pages, which `isWide` counts for two side by side; without
// it, for this browser's notebook.
export const readJournal = async (year: string, isWide?: boolean) => {
  const { hidden, cards, finished, ...rest } = await readYear(year);
  const wide = isWide ?? rest.isWide;
  const seriesCount = seriesPages(rest.series, wide).length;
  // Each challenge started has a page of its own, with its name.
  const sections = shownSections().filter(({ slug }) => !hidden.includes(slug)).map((section) => {
    if (section.slug === "reviews") return { ...section, reviews: rest.reviews };
    return section.slug === "challenges"
      ? { ...section, more: cards.map(challengeName), moreNumbers: challengeNumbers(cards), moreTitles: challengeGroups(cards) }
      : section;
  });
  const pages = journalPages(Number(year), sections, {
    series: seriesCount,
    mosaic: mosaicPageCount(finished),
    graveyard: graveyardPageCount(rest.graves.length),
    "reading-list": readingListPageCount(finished),
  });
  return { ...rest, isWide: wide, hidden, cards, seriesCount, pages };
};

// The matrix is made of the books of the month, and changing one of those says what it
// does to the matrix, so they come together.
const readMonths = async (userId: string, year: number) => {
  const favorites = await getMonthFavorites(userId, year);
  return { favorites, matrix: await getMatrix(userId, favorites) };
};

// What's written on these pages, and no more.
export const readSections = async (
  userId: string,
  year: number,
  { series, graves, today }: Pick<Awaited<ReturnType<typeof readYear>>, "series" | "graves" | "today">,
  pages: readonly JournalPage[],
): Promise<JournalData> => {
  const hasReadingTracker = pages.some(
    ({ section }) => section?.slug === "reading-tracker",
  );
  const reviewIds = pages.flatMap((page) => reviewOn(page)?.id ?? []);
  const hasMosaic = pages.some(({ section }) => section?.slug === "mosaic");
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
    goalsReached,
    finishedYears,
    finishedMonths,
    yearNumbers,
    addedYears,
    yearRecords,
    thenVsNow,
    yearFavorites,
    readingList,
    authors,
    publishers,
    reviews,
  ] = await Promise.all([
      // On every page, so the notebook closes at once from any of them (F16).
      getCoverMessage(userId, year),
      pages.some(({ section }) => section?.slug === "tbr")
        ? getTbrYears(userId, year)
        : undefined,
      series.length === 0 &&
      pages.some(({ section }) => section?.slug === "series")
        ? countUnfinished(userId, year)
        : undefined,
      hasReadingTracker ? getTrackerDays(userId, year) : undefined,
      hasReadingTracker || hasMosaic
        ? getYearGoals(userId, year)
        : undefined,
      // Its books and genres are Booktris's too.
      hasMosaic || pages.some(({ section }) => section?.slug === "booktris")
        ? getMosaic(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "challenges")
        ? getChallenges(userId, year)
        : undefined,
      pages.some(({ section, number }) => section?.slug === "challenges" && number === 1)
        ? getTropeGenres(userId)
        : undefined,
      pages.some(({ section }) => section?.slug === "favorites" || section?.slug === "matrix")
        ? readMonths(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "goals")
        ? getGoalsReached(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getFinishedYears(userId)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getFinishedByMonth(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getYearNumbers(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getBooksAdded(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getYearRecords(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getThenVsNow(userId, year, today)
        : undefined,
      pages.some(({ section }) => section?.slug === "statistics")
        ? getYearFavorites(userId, [year - 1, year], today)
        : undefined,
      pages.some(({ section }) => section?.slug === "reading-list")
        ? getReadingList(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "authors")
        ? getAuthors(userId, year)
        : undefined,
      pages.some(({ section }) => section?.slug === "publishers")
        ? getPublishers(userId, year)
        : undefined,
      reviewIds.length > 0 ? getReviews(userId, reviewIds, year) : undefined,
    ]);
  return {
    current: currentYear(today),
    coverMessage,
    tbr,
    series,
    unfinishedSeries,
    readingDays,
    dailyGoal: goals?.day,
    yearGoal: goals?.year,
    mosaic,
    challenges,
    tropeGenres,
    favorites: months?.favorites,
    matrix: months?.matrix,
    goals: goalsReached,
    finishedYears,
    finishedMonths,
    yearNumbers,
    addedYears,
    yearRecords,
    thenVsNow,
    yearFavorites,
    graves,
    authors,
    publishers,
    readingList,
    reviews,
  };
};
