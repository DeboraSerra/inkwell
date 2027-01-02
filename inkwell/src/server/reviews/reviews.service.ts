import "server-only";
import { NotFoundError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { shownGenre } from "@/server/library/book-topics.rules";
import { shortDate } from "@/server/library/read-label.rules";
import { sortByEnd } from "@/server/library/read-order.rules";
import { listReadsFinished } from "@/server/reading-list/reading-list.model";
import type { Ratings, Review, ReviewPage } from "@/types/reviews.type";
import * as reviewModel from "./review.model";
import { reviewLength } from "./review.rules";

// The year's reviews, one for each finished read, a reread too, by the day they were
// finished (11.2a). Those given up on are in the graveyard (chosen by the user).
export async function listReviewPages(userId: string, year: number): Promise<ReviewPage[]> {
  const { startDate, endDate } = goalYear(year);
  return sortByEnd(await listReadsFinished(userId, startDate, endDate)).map(({ id, userBook }) => ({ id, title: userBook.book.title }));
}

// These reviews, for a notebook of this year.
export async function getReviews(userId: string, readIds: string[], year: number): Promise<Review[]> {
  const reads = await reviewModel.listReviewedReads(userId, readIds);
  return reads.map(({ id, userBook, review, startedAt, startedAtPrecision, endedAt, endedAtPrecision }) => {
    const { book } = userBook;
    return {
      id,
      title: book.title,
      authors: userBook.authors.length ? userBook.authors : book.authors,
      coverUrl: userBook.coverUrl ?? book.coverUrl,
      genre: shownGenre(
        { genre: userBook.genre?.name ?? null, genreEdited: userBook.genreEdited },
        book.genres.map(({ genre, source, createdAt }) => ({ name: genre.name, source, createdAt })),
      ),
      publishedYear: book.publishedYear,
      length: reviewLength({ formats: userBook.formats, pageCount: userBook.pageCount ?? book.pageCount, audioMinutes: userBook.audioMinutes }),
      // Those owned, until the review says which one was read (11.2b2).
      formats: userBook.formats,
      started: startedAt && shortDate(startedAt, startedAtPrecision, year),
      finished: endedAt && shortDate(endedAt, endedAtPrecision, year),
      rating: review?.rating ?? null,
      spice: review?.spice ?? null,
    };
  });
}

// The year whose notebook has a read's review, or null for none: another reader's, one not
// finished, or one with no date.
export async function findReviewYear(userId: string, readId: string): Promise<number | null> {
  return (await reviewModel.findFinishedRead(userId, readId))?.endedAt?.getUTCFullYear() ?? null;
}

// Saves both ratings of a finished read, null for one not given (11.2b).
export async function saveRatings(userId: string, readId: string, ratings: Ratings) {
  if (!(await reviewModel.findFinishedRead(userId, readId))) throw new NotFoundError("That book isn't among your finished ones anymore.");
  await reviewModel.saveRatings(readId, ratings);
}
