import type { BookDetails } from "./books.type";

// The book the Librarian picked, with what helps the reader decide.
export type PickedBook = Pick<
  BookDetails,
  "id" | "title" | "authors" | "coverUrl" | "formats" | "genre" | "trope" | "pageCount" | "audioMinutes" | "lengthCategory"
>;

// `startedOver` when every book had been picked, so they all count again. No
// book when the TBR is empty.
export type LibrarianPick = { book?: PickedBook; startedOver?: boolean };

export type PickBookResult = LibrarianPick & { error?: string };
