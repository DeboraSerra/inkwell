import type { ListedBook } from "./stats.type";

// A drawer of the notebook's card catalogue: a publisher (F27) or an author (F33), how many
// finished reads they have in the year, and their books, a reread one once. Only an author
// has a `tbr`. No name is the books with none known.
export type DrawerRow = { name: string | null; count: number; finished: ListedBook[]; tbr?: ListedBook[] };

// A finished read with its publisher, and a book with its authors.
export type PublishedRead = ListedBook & { publisher: string | null };
export type AuthoredBook = Pick<ListedBook, "id" | "title" | "coverUrl"> & { authors: string[] };
