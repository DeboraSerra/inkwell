import { authorSearchText } from "@/server/books/dedupe";
import { shownPublisher } from "@/server/books/publisher.rules";
import type { EntryEdition, LibraryCatalogRow, MergeBook, MergeChoices, MergeDetail, MergeDetails, MergeSide, OwnDetails } from "@/types/library.type";
import { catalogTopics, readerTopics, shownTopics } from "./book-topics.rules";

// Merging two books by hand (F19): what each shows, and what the reader chose of the two.
// Pure functions.

export const MERGE_DETAILS = ["coverUrl", "authors", "pageCount", "audioMinutes", "genre", "trope", "tags"] as const satisfies readonly MergeDetail[];

const otherOf = (side: MergeSide): MergeSide => (side === "this" ? "other" : "this");

const isKnown = (value: MergeDetails[MergeDetail]) => (Array.isArray(value) ? value.length > 0 : Boolean(value));

const isSame = (a: MergeDetails[MergeDetail], b: MergeDetails[MergeDetail]) => JSON.stringify(a) === JSON.stringify(b);

// A library entry as the reader sees it, their own details first.
export function mergeBook(row: LibraryCatalogRow, editions: readonly EntryEdition[]): MergeBook {
  const { book } = row;
  return {
    title: book.title,
    subtitle: book.subtitle,
    language: editions.find(({ bookId }) => bookId === row.bookId)?.language ?? book.language ?? undefined,
    publisher: shownPublisher(row.publisher, book) ?? undefined,
    publishedYear: book.publishedYear ?? undefined,
    isbn13: book.isbn13 ?? undefined,
    coverUrl: row.coverUrl ?? book.coverUrl,
    authors: row.authors.length ? row.authors : book.authors,
    pageCount: row.pageCount ?? book.pageCount,
    audioMinutes: row.audioMinutes,
    ...shownTopics(readerTopics(row), catalogTopics(book)),
  };
}

// The details to choose between. One only a single book has is kept without asking.
export const askedDetails = (books: Record<MergeSide, MergeBook>): MergeDetail[] =>
  MERGE_DETAILS.filter(
    (detail) => isKnown(books.this[detail]) && isKnown(books.other[detail]) && !isSame(books.this[detail], books.other[detail]),
  );

export function chosenDetails(books: Record<MergeSide, MergeBook>, { details }: MergeChoices): MergeDetails {
  const chosen = <K extends MergeDetail>(detail: K): MergeDetails[K] => {
    const side = details[detail];
    const value = books[side][detail];
    return isKnown(value) ? value : books[otherOf(side)][detail];
  };
  return {
    coverUrl: chosen("coverUrl"),
    authors: chosen("authors"),
    pageCount: chosen("pageCount"),
    audioMinutes: chosen("audioMinutes"),
    genre: chosen("genre"),
    trope: chosen("trope"),
    tags: chosen("tags"),
  };
}

// Stored as the reader's own only where they aren't what the main edition's book has, so
// later fixes to the catalog still reach it.
export function ownDetailsFor(chosen: MergeDetails, book: Pick<MergeDetails, "authors" | "pageCount" | "coverUrl">): Omit<OwnDetails, "publisher"> {
  const authors = isSame(chosen.authors, book.authors) ? [] : chosen.authors;
  return {
    authors,
    authorSearch: authorSearchText(authors),
    pageCount: chosen.pageCount === book.pageCount ? null : chosen.pageCount,
    coverUrl: chosen.coverUrl === book.coverUrl ? null : chosen.coverUrl,
  };
}
