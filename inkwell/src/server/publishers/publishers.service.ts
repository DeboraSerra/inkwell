import "server-only";
import { shownPublisher } from "@/server/books/publisher.rules";
import { goalYear } from "@/server/goals/goal.rules";
import type { DrawerRow } from "@/types/drawers.type";
import { listPublishedReads } from "./publishers.model";
import { groupByPublisher } from "./publishers.rules";

// The publishers of the books finished in a year (F27), a reread counted again as in the
// rest of the journal.
export async function getPublishers(userId: string, year: number): Promise<DrawerRow[]> {
  const { startDate, endDate } = goalYear(year);
  const reads = await listPublishedReads(userId, startDate, endDate);
  return groupByPublisher(reads.map(({ id, review, userBook }) => ({ readId: id, rating: review?.rating ?? null, id: userBook.id, title: userBook.book.title, coverUrl: userBook.coverUrl ?? userBook.book.coverUrl, publisher: shownPublisher(userBook.publisher, userBook.book) })));
}
