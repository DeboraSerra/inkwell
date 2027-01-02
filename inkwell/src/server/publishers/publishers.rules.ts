import { booksOf, drawersInOrder } from "@/server/books/drawer-books.rules";
import { publisherKey, tidyPublisher } from "@/server/books/publisher.rules";
import { commonSpelling } from "@/server/books/spelling.rules";
import type { DrawerRow, PublishedRead } from "@/types/drawers.type";

// The year's publishers (F27). Pure functions with no I/O.

// Each publisher with its finished reads, in order (drawersInOrder). Those with none known are last.
export function groupByPublisher(reads: readonly PublishedRead[]): DrawerRow[] {
  const groups = Map.groupBy(reads, ({ publisher }) => (publisher ? publisherKey(publisher) : null));
  const unknown = groups.get(null) ?? [];
  groups.delete(null);
  const rows = drawersInOrder([...groups.values()].map((group) => ({
    name: commonSpelling(group.map(({ publisher }) => tidyPublisher(publisher ?? ""))),
    count: group.length,
    finished: booksOf(group),
    reads: group,
  })));
  return unknown.length > 0 ? [...rows, { name: null, count: unknown.length, finished: booksOf(unknown) }] : rows;
}
