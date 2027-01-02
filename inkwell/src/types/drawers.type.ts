import type { ListedBook } from "./stats.type";

// A drawer of the notebook's card catalogue: a publisher (F27) or an author (F33), how many
// finished reads they have in the year, and their books, a reread one once. Only an author
// has a `tbr`. No name is the books with none known.
export type DrawerRow = { name: string | null; count: number; finished: ListedBook[]; tbr?: ListedBook[] };

// A drawer with the reads it was made from, which decide its place. `rating` is in half
// stars, and null or left out for one not rated.
type RatedBook = { rating?: number | null };
export type FilledDrawer = DrawerRow & { name: string; reads: readonly RatedBook[] };

// A finished read with its publisher, and a book with its authors.
export type PublishedRead = ListedBook & RatedBook & { publisher: string | null };
export type AuthoredBook = Pick<ListedBook, "id" | "title" | "coverUrl" | "readId"> & RatedBook & { authors: string[] };
