// Which genre, trope and tags a shelf book shows, and what a reader's edit of
// them stores. Pure, so it's unit-tested without the database.
import { TagSource } from "@/generated/prisma/enums";
import type { CatalogTopics, LibraryTopicRow, ReaderTopics, TaggedName, TopicChoice, TopicRows } from "@/types/library.type";
import type { TopicNames } from "@/types/shelf.type";

// The reader's own pick first (USER, from 5b6), then the oldest; null for none.
export function firstTopic(rows: TaggedName[]) {
  const sorted = [...rows].sort(
    (a, b) =>
      Number(b.source === TagSource.USER) - Number(a.source === TagSource.USER) ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
  return sorted.at(0)?.name ?? null;
}

// The one genre a book shows: the reader's own once edited, else the catalog's.
export const shownGenre = (userBook: Pick<ReaderTopics, "genre" | "genreEdited">, catalog: TaggedName[]) =>
  userBook.genreEdited ? userBook.genre : firstTopic(catalog);

// A library row's topics, in the shape shownTopics takes.
export const catalogTopics = (book: TopicRows): CatalogTopics => ({
  genres: book.genres.map(({ genre, source, createdAt }) => ({ name: genre.name, source, createdAt })),
  tropes: book.tropes.map(({ trope, source, createdAt }) => ({ name: trope.name, source, createdAt })),
  // The column has no default, so a book without tags can hold NULL.
  tags: book.tags,
});

export const readerTopics = (row: {
  genre: { name: string } | null;
  genreEdited: boolean;
  trope: { name: string } | null;
  tropeEdited: boolean;
  tags: string[] | null;
  tagsEdited: boolean;
}): ReaderTopics => ({
  genre: row.genre?.name ?? null,
  genreEdited: row.genreEdited,
  trope: row.trope?.name ?? null,
  tropeEdited: row.tropeEdited,
  tags: row.tags ?? [],
  tagsEdited: row.tagsEdited,
});

// What a reader sees: their own value once they've edited it (null or empty
// meaning they removed it), else the catalog's.
export function shownTopics(userBook: ReaderTopics, catalog: CatalogTopics) {
  return {
    genre: shownGenre(userBook, catalog.genres),
    trope: userBook.tropeEdited ? userBook.trope : firstTopic(catalog.tropes),
    tags: userBook.tagsEdited ? userBook.tags : (catalog.tags ?? []),
  };
}

const sameTags = (a: string[], b: string[]) => a.length === b.length && a.every((tag, i) => tag === b[i]);

// A reader's edit, kept only where it differs from the catalog's, so setting a
// value back to the catalog's follows the catalog again (as authors do).
export function topicEdits(edit: TopicChoice, catalog: { genre: string | null; trope: string | null; tags: string[] }) {
  return {
    genre: edit.genre === catalog.genre ? { edited: false, name: null } : { edited: true, name: edit.genre },
    trope: edit.trope === catalog.trope ? { edited: false, name: null } : { edited: true, name: edit.trope },
    tags: sameTags(edit.tags, catalog.tags) ? { edited: false, tags: [] } : { edited: true, tags: edit.tags },
  };
}

// The genres and tropes in use in a library, the way the shelf filter matches
// them: a reader's own once edited (none if they removed it), else every one
// the catalog has. So each name listed finds at least one book.
export function topicsInUse(rows: LibraryTopicRow[]): TopicNames {
  const genres = new Set<string>();
  const tropes = new Set<string>();
  for (const row of rows) {
    const rowGenres = row.genreEdited ? [row.genre?.name] : row.book.genres.map(({ genre }) => genre.name);
    const rowTropes = row.tropeEdited ? [row.trope?.name] : row.book.tropes.map(({ trope }) => trope.name);
    for (const name of rowGenres) if (name) genres.add(name);
    for (const name of rowTropes) if (name) tropes.add(name);
  }
  return { genres: [...genres].sort(), tropes: [...tropes].sort() };
}
