import { publisherKey, tidyPublisher } from "@/server/books/publisher.rules";
import type { PublisherRow } from "@/types/publishers.type";

// The year's publishers (F27). Pure functions with no I/O, shared with the page.

// The cabinet's drawers, as many as fit on the smallest notebook (PublisherTracker.tsx).
export const DRAWERS = 18;

// The spelling most of its books have, then the shortest.
function nameOf(publishers: readonly string[]) {
  const spellings = new Map<string, number>();
  for (const publisher of publishers) {
    const name = tidyPublisher(publisher);
    spellings.set(name, (spellings.get(name) ?? 0) + 1);
  }
  const [[name]] = [...spellings].sort(([a, of], [b, other]) => other - of || a.length - b.length || a.localeCompare(b, "en"));
  return name;
}

// Each publisher with its number of books, from each book's, most read first. Those with
// none known are last.
export function groupByPublisher(publishers: readonly (string | null)[]): PublisherRow[] {
  const known = publishers.flatMap((publisher) => publisher || []);
  const rows = [...Map.groupBy(known, publisherKey).values()].map((group) => ({ name: nameOf(group), count: group.length }));
  rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
  const unknown = publishers.length - known.length;
  return unknown > 0 ? [...rows, { name: null, count: unknown }] : rows;
}

// The publishers with a drawer of their own, and those that share the last one when there
// are more (asked by the user). The books with no publisher always have theirs.
export function fillDrawers(rows: readonly PublisherRow[]) {
  if (rows.length <= DRAWERS) return { shown: [...rows], others: [] };
  const known = rows.filter(({ name }) => name);
  const unknown = rows.filter(({ name }) => !name);
  const room = DRAWERS - 1 - unknown.length;
  return { shown: [...known.slice(0, room), ...unknown], others: known.slice(room) };
}
