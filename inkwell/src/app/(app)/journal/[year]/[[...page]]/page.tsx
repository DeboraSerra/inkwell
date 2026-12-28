import { Journal } from "@/components/pages/journal";
import { CHALLENGES, challengeName } from "@/lib/challenge-kinds";
import {
  journalPages,
  journalPath,
  nearbyPages,
  openPage,
  shownSections,
} from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { getChallenges, getStartedKinds } from "@/server/challenges/challenge.service";
import { getYearGoals } from "@/server/goals/goal.service";
import { getTrackerDays } from "@/server/journal/journal.service";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import { getCoverMessage } from "@/server/notebook/notebook.service";
import { SERIES_PER_YEAR, seriesPages } from "@/server/series/series.rules";
import {
  countUnfinished,
  getTrackedSeries,
} from "@/server/series/series.service";
import { mosaicPageCount } from "@/server/stats/mosaic.rules";
import {
  getFinishedCount,
  getJournalYears,
  getMosaic,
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
  const [series, finished, kinds, isWide] = await Promise.all([
    known ? getTrackedSeries(user.id, known) : [],
    known ? getFinishedCount(user.id, known) : 0,
    known ? getStartedKinds(user.id, known) : [],
    isNotebookWide(),
  ]);
  return { user, known, series, finished, kinds, isWide };
});

const open = async (params: JournalRouteProps["params"]) => {
  const { year, page = [] } = await params;
  const { user, known, series, finished, kinds, isWide } = await readYear(year);
  const seriesCount = seriesPages(series, isWide).length;
  const seriesPage =
    page.length === 2 && page[0] === "series" ? Number(page[1]) : 0;
  // Each challenge started has a page of its own, with its name.
  const sections = shownSections().map((section) =>
    section.slug === "challenges"
      ? { ...section, more: kinds.map(challengeName) }
      : section,
  );
  const challengeNumber =
    page.length === 2 && page[0] === "challenges" ? Number(page[1]) : 0;
  const pages = journalPages(Number(year), sections, {
    series: seriesCount,
    mosaic: mosaicPageCount(finished),
  });
  return {
    user,
    known,
    series,
    seriesCount,
    isWide,
    year,
    pages,
    // One left behind when its only series was removed, or that only a smaller
    // screen has.
    isPastSeries: seriesPage > seriesCount && seriesPage <= SERIES_PER_YEAR,
    // The page of a challenge that was removed.
    isPastChallenge:
      challengeNumber > kinds.length + 1 &&
      challengeNumber <= CHALLENGES.length + 1,
    opened: openPage(pages, ["/journal", year, ...page].join("/")),
  };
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
    isWide,
    pages,
    opened,
    isPastSeries,
    isPastChallenge,
  } = await open(params);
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
      isWide={isWide}
    />
  );
}
