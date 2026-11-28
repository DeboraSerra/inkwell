import { sortReads } from "@/server/library/read-order.rules";
import * as statsModel from "./stats.model";
import type { CurrentlyReadingList } from "@/types/stats.type";
import { sortByLatestStart } from "./stats.rules";

// How many books the dashboard's "Currently reading" shows; "See all" opens the shelf.
const READING_NOW_LIMIT = 6;

// The books being read, the most recently started first, with the reader's
// details over the catalog's. Counted on each request, never stored.
export async function listCurrentlyReading(userId: string, limit = READING_NOW_LIMIT): Promise<CurrentlyReadingList> {
  const rows = await statsModel.listReadingBooks(userId);
  const keyed = rows.map((row) => {
    // The current read: the open one, or else the latest by its dates.
    const current = sortReads(row.readThroughs).at(0);
    return { id: row.id, addedAt: row.addedAt, startedAt: current?.startedAt ?? null, row };
  });
  const books = sortByLatestStart(keyed)
    .slice(0, limit)
    .map(({ row }) => ({
      id: row.id,
      title: row.book.title,
      authors: row.authors.length ? row.authors : row.book.authors,
      coverUrl: row.coverUrl ?? row.book.coverUrl,
    }));
  return { books, total: rows.length };
}
