import type { BookFormat } from "@/generated/prisma/enums";
import type { EntryEdition } from "@/types/library.type";

// The editions of one library entry, main edition first (F8). Pure functions. An entry with
// no rows has one edition: its own book, with all its formats.

const unique = (formats: readonly BookFormat[]) => [...new Set(formats)];

export const editionsOf = (
  entry: { bookId: string; formats: BookFormat[] },
  rows: readonly EntryEdition[],
): EntryEdition[] =>
  rows.length > 0
    ? rows.map(({ bookId, formats, language }) => ({
        bookId,
        formats,
        language,
      }))
    : [{ bookId: entry.bookId, formats: entry.formats, language: null }];

export const allFormats = (editions: readonly EntryEdition[]) =>
  unique(editions.flatMap(({ formats }) => formats));

// Whether rows are needed: one edition with nothing of its own is the entry itself.
export const needsRows = (editions: readonly EntryEdition[]) =>
  editions.length > 1 || editions.some(({ language }) => language !== null);

export function addFormatsTo(
  editions: readonly EntryEdition[],
  bookId: string,
  formats: readonly BookFormat[],
): EntryEdition[] {
  return editions.map((edition) =>
    edition.bookId === bookId
      ? { ...edition, formats: unique([...edition.formats, ...formats]) }
      : edition,
  );
}

// The editions once the book's formats were changed as a whole: one taken off goes from every
// edition, and a new one goes to the main edition.
export function withFormats(
  editions: readonly EntryEdition[],
  mainId: string,
  formats: readonly BookFormat[],
): EntryEdition[] {
  const added = formats.filter(
    (format) => !allFormats(editions).includes(format),
  );
  const kept = editions.map((edition) => ({
    ...edition,
    formats: edition.formats.filter((format) => formats.includes(format)),
  }));
  return addFormatsTo(kept, mainId, added);
}

// One edition in place of another, with the formats of both.
export function swapEdition(
  editions: readonly EntryEdition[],
  oldId: string,
  newId: string,
): EntryEdition[] {
  const formats =
    editions.find(({ bookId }) => bookId === oldId)?.formats ?? [];
  if (editions.some(({ bookId }) => bookId === newId)) {
    return addFormatsTo(
      editions.filter(({ bookId }) => bookId !== oldId),
      newId,
      formats,
    );
  }
  return editions.map((edition) =>
    edition.bookId === oldId
      ? { bookId: newId, formats, language: null }
      : edition,
  );
}

// Two lists as one, an edition in both once.
export function joinEditions(editions: readonly EntryEdition[], others: readonly EntryEdition[]): EntryEdition[] {
  let joined = [...editions];
  for (const other of others) {
    if (joined.some(({ bookId }) => bookId === other.bookId)) joined = addFormatsTo(joined, other.bookId, other.formats);
    else joined.push(other);
  }
  return joined;
}

export const mainFirst = (
  editions: readonly EntryEdition[],
  mainId: string,
) => [
  ...editions.filter(({ bookId }) => bookId === mainId),
  ...editions.filter(({ bookId }) => bookId !== mainId),
];
