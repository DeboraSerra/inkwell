import "server-only";
import { NotFoundError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { shownGenre } from "@/server/library/book-topics.rules";
import { shortDate } from "@/server/library/read-label.rules";
import { sortByEnd } from "@/server/library/read-order.rules";
import { listReadsFinished } from "@/server/reading-list/reading-list.model";
import type { Review, ReviewAnswers, ReviewPage, ReviewText } from "@/types/reviews.type";
import { knownFormats } from "./formats-read.rules";
import * as reviewModel from "./review.model";
import { readReviewText } from "./review-text.schema";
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
    const formats = knownFormats(review, userBook.formats);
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
      length: reviewLength({ formats, pageCount: userBook.pageCount ?? book.pageCount, audioMinutes: userBook.audioMinutes }),
      formats,
      started: startedAt && shortDate(startedAt, startedAtPrecision, year),
      finished: endedAt && shortDate(endedAt, endedAtPrecision, year),
      rating: review?.rating ?? null,
      spice: review?.spice ?? null,
      text: readReviewText(review?.body),
    };
  });
}

// The year whose notebook has a read's review, or null for none: another reader's, one not
// finished, or one with no date.
export async function findReviewYear(userId: string, readId: string): Promise<number | null> {
  return (await reviewModel.findFinishedRead(userId, readId))?.endedAt?.getUTCFullYear() ?? null;
}

async function requireFinished(userId: string, readId: string) {
  if (!(await reviewModel.findFinishedRead(userId, readId))) throw new NotFoundError("That book isn't among your finished ones anymore.");
}

// Saves both ratings of a finished read, null for one not given (11.2b), and the formats it
// was read in (11.2b2).
export async function saveRatings(userId: string, readId: string, answers: ReviewAnswers) {
  await requireFinished(userId, readId);
  await reviewModel.saveRatings(readId, answers);
}

// Saves what the reader wrote of a finished read, or null for nothing (11.2c).
export async function saveText(userId: string, readId: string, text: ReviewText | null) {
  await requireFinished(userId, readId);
  await reviewModel.saveText(readId, text);
}
