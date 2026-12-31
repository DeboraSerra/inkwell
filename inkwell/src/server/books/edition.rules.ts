import type { EditionDetails } from "@/types/books.type";

const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const differ = (a?: string | null, b?: string | null) =>
  Boolean(a && b) && plain(a ?? "") !== plain(b ?? "");

// Whether a catalog book with a record's title and authors can be the same edition (F8).
// Two ISBNs, publishers or languages are two editions; a detail either lacks tells nothing.
export const canBeEdition = (book: EditionDetails, found: EditionDetails) =>
  !differ(book.isbn13, found.isbn13) &&
  !differ(book.publisher, found.publisher) &&
  !differ(book.language, found.language);
