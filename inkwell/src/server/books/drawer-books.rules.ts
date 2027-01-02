import type { DrawerRow, FilledDrawer } from "@/types/drawers.type";
import type { ListedBook } from "@/types/stats.type";

// The books of these reads, first to last, each once with its last read, by title. `times` is only on those read more than once.
export const booksOf = (reads: readonly ListedBook[]): ListedBook[] =>
  [...Map.groupBy(reads, ({ id }) => id).values()]
    .map((group) => {
      const [{ id, title, coverUrl }] = group;
      const readId = group.at(-1)?.readId;
      return { id, title, coverUrl, ...(readId && { readId }), ...(group.length > 1 && { times: group.length }) };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "en"));

// The average of those rated (chosen by the user), or under any rating when none is.
const averageRating = ({ reads }: FilledDrawer) => {
  const ratings = reads.flatMap(({ rating }) => rating ?? []);
  return ratings.length > 0 ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0;
};

// The most read first, then the best rated, then by name (11.2h1). The first ones get a
// drawer when there isn't one for each (lib/drawers.ts).
export const drawersInOrder = (drawers: readonly FilledDrawer[]): DrawerRow[] =>
  drawers
    .toSorted((a, b) => b.count - a.count || averageRating(b) - averageRating(a) || a.name.localeCompare(b.name, "en"))
    .map(({ reads: _reads, ...row }) => row);
