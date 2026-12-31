import type { ListedBook } from "@/types/stats.type";

// The books of these reads, each once, by title. `times` is only on those read more than once.
export const booksOf = (reads: readonly ListedBook[]): ListedBook[] =>
  [...Map.groupBy(reads, ({ id }) => id).values()]
    .map((group) => {
      const [{ id, title, coverUrl }] = group;
      return { id, title, coverUrl, ...(group.length > 1 && { times: group.length }) };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "en"));
