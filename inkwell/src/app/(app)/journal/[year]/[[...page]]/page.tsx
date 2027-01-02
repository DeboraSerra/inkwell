import { Journal } from "@/components/pages/journal";
import { MOST_CHALLENGES } from "@/lib/challenge-kinds";
import { journalPath, nearbyPages, openPage, reviewPath } from "@/lib/journal-pages";
import { findReviewYear } from "@/server/reviews/reviews.service";
import { SERIES_PER_YEAR } from "@/server/series/series.rules";
import type { JournalRouteProps } from "@/types/journal.type";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { readJournal, readSections } from "../read-journal";

const open = async (params: JournalRouteProps["params"]) => {
  const { year, page = [] } = await params;
  const { hidden, cards, ...journal } = await readJournal(year);
  const numberIn = (slug: string) =>
    page.length === 2 && page[0] === slug ? Number(page[1]) : 0;
  const seriesPage = numberIn("series");
  const challengeNumber = numberIn("challenges");
  return {
    ...journal,
    year,
    // One left behind when its only series was removed, or that only a smaller
    // screen has.
    isPastSeries:
      seriesPage > journal.seriesCount && seriesPage <= SERIES_PER_YEAR,
    // The page of a challenge that was removed.
    isPastChallenge:
      challengeNumber > cards.length + 1 && challengeNumber <= MOST_CHALLENGES,
    // A section this past year never used, or that the reader took out (F39).
    isHidden: hidden.includes(page[0]),
    // The reviews' own address, and a read's.
    isReviews: page[0] === "reviews" && page.length === 1,
    reviewId: page[0] === "reviews" && page.length === 2 ? page[1] : undefined,
    opened: openPage(journal.pages, ["/journal", year, ...page].join("/")),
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
    description: opened ? `Your reading notebook for ${year}.` : "Your reading notebook, one for each year.",
  };
}

export default async function JournalPageRoute({ params }: JournalRouteProps) {
  const {
    user,
    today,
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
    isReviews,
    reviewId,
    reviews,
  } = await open(params);
  if (known && isHidden) redirect(journalPath(known, "contents"));
  if (known && isPastSeries)
    redirect(journalPath(known, "series", seriesCount));
  if (known && isPastChallenge) redirect(journalPath(known, "challenges"));
  const firstReview = reviews.at(0);
  if (known && isReviews && firstReview) redirect(reviewPath(known, firstReview.id));
  // Finished in another year, or its date was changed since.
  if (!opened && reviewId) {
    const year = await findReviewYear(user.id, reviewId);
    if (year && year !== known) redirect(reviewPath(year, reviewId));
  }
  if (!known || !opened) notFound();
  const { path } = opened.page;
  // Only what the pages that come with this one need.
  const data = await readSections(
    user.id,
    known,
    { series, graves, today },
    nearbyPages(pages, path),
  );
  return (
    <Journal year={known} pages={pages} path={path} isWide={isWide} {...data} />
  );
}
