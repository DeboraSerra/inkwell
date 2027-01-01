import { booksOf } from "@/server/books/drawer-books.rules";
import { isAuthorName, normalizeAuthorName } from "@/server/books/dedupe";
import { commonSpelling } from "@/server/books/spelling.rules";
import type { AuthoredBook, DrawerRow } from "@/types/drawers.type";

// The authors of a year's reads (F33). Pure functions with no I/O.

// Each book once for each of its authors, however many ways it writes one.
const byAuthor = (books: readonly AuthoredBook[]) =>
  Map.groupBy(
    books.flatMap(({ authors, ...book }) =>
      [...new Map(authors.filter(isAuthorName).map((name) => [normalizeAuthorName(name), name.trim()]))].map(([key, author]) => ({ ...book, key, author })),
    ),
    ({ key }) => key,
  );

// Each author with their finished reads, most read first, and their books on the TBR. One
// only on the TBR isn't there (asked by the user).
export function groupByAuthor(reads: readonly AuthoredBook[], waiting: readonly AuthoredBook[]): DrawerRow[] {
  const tbr = byAuthor(waiting);
  return [...byAuthor(reads)]
    .map(([key, group]) => ({
      name: commonSpelling(group.map(({ author }) => author)),
      count: group.length,
      finished: booksOf(group),
      tbr: booksOf(tbr.get(key) ?? []),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
}
