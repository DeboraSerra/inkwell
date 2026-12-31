import "server-only";
import { goalYear } from "@/server/goals/goal.rules";
import { shortDate } from "@/server/library/read-label.rules";
import { sortByEnd } from "@/server/library/read-order.rules";
import type { ListedRead } from "@/types/reading-list.type";
import { listReadsFinished } from "./reading-list.model";
import { dummyRating } from "./reading-list.rules";

// The reads finished in a year, by the day they were finished, a reread too (11k). Those
// given up on are in the graveyard.
export async function getReadingList(userId: string, year: number): Promise<ListedRead[]> {
  const { startDate, endDate } = goalYear(year);
  return sortByEnd(await listReadsFinished(userId, startDate, endDate)).map(({ id, userBook, ...read }) => {
    const started = shortDate(read.startedAt, read.startedAtPrecision, year);
    const finished = shortDate(read.endedAt, read.endedAtPrecision, year);
    return {
      id,
      bookId: userBook.id,
      title: userBook.book.title,
      authors: userBook.authors.length ? userBook.authors : userBook.book.authors,
      // Those owned, until the reviews say which one was read (11.2b).
      formats: userBook.formats,
      started: read.startedAt && started !== finished ? started : null,
      finished,
      rating: dummyRating(id),
    };
  });
}
