// A book on the dashboard's "Currently reading": the reader's details over the
// catalog's. Reading progress comes with the journal (Phase 11).
export type ReadingNowBook = {
  id: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
};

export type CurrentlyReadingList = { books: ReadingNowBook[]; total: number };
