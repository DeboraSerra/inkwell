import "server-only";
import type { BookFormat } from "@/generated/prisma/enums";
import { deletePrivateBook } from "@/server/books/book.model";
import { fillMissingDetails, fillMissingIsbn, findEdition, findOrCreateEdition } from "@/server/books/book.service";
import { withBlanksFilled } from "@/server/books/catalog-blanks.rules";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { shownPublisher } from "@/server/books/publisher.rules";
import { lookupById, lookupIsbn } from "@/server/metadata/metadata.service";
import { moveSeriesBook } from "@/server/series/tracked-series.model";
import { recordTbrChanges } from "@/server/tbr/tbr.service";
import type { BookEditionDetails, EditionPreview, FoundDetails } from "@/types/books.type";
import type { BookEditionRow, EditionChange, EditionChoice, EntryEdition, EntryToReplace, FoundLookup, MergedEntry, OwnDetails, UserBookEntry } from "@/types/library.type";
import type { Tx } from "@/types/server.type";
import { findEditions, findEditionsWithBooks, setEditions } from "./book-edition.model";
import { addFormatsTo, allFormats, editionsOf, joinEditions, mainFirst, needsRows, swapEdition, withFormats } from "./edition-list.rules";
import * as libraryModel from "./library.model";
import { detailsAfter, earliestStart, mergedEntry, mergedState, repeatedReads } from "./merge.rules";
import * as readModel from "./read-through.model";
import { createReplacedBook, findReplacedBook, moveReplacedBooks } from "./replaced-book.model";
import { changeFormats } from "./status.rules";

// The editions of a book in the library (F8): keeping several in one entry, and replacing one
// with another, as a document is with its published book (8.3b). Every function takes the signed-in user's id first.

const NOT_IN_LIBRARY = "Book not found in your library";
const SAME_EDITION = "That's the edition you already have.";
const ALREADY_EDITION = "This book already has that edition.";
const NO_EDITION = "That edition is no longer on this book.";

// Two reads still going are one, with the days of both.
async function joinOpenReads(userId: string, keepId: string, dropId: string, tx: Tx) {
  const open = await readModel.findChangeableReads(userId, [keepId, dropId], tx);
  const kept = open.find(({ userBookId }) => userBookId === keepId);
  const dropped = open.find(({ userBookId }) => userBookId === dropId);
  if (!kept || !dropped) return;
  await readModel.updateReadDates(userId, kept.id, earliestStart(kept, dropped), tx);
  await readModel.joinReads(userId, dropped.id, kept.id, tx);
}

const loadEditions = async (userId: string, entry: { id: string; bookId: string; formats: BookFormat[] }, tx: Tx) =>
  editionsOf(entry, await findEditions(userId, entry.id, tx));

const storeEditions = (userId: string, userBookId: string, editions: EntryEdition[], tx: Tx) =>
  setEditions(userId, userBookId, needsRows(editions) ? editions : [], tx);

// After the book's formats changed as a whole, from its menu or the edit form.
export async function syncEditions(userId: string, entry: { id: string; bookId: string }, formats: BookFormat[], tx: Tx) {
  const rows = await findEditions(userId, entry.id, tx);
  if (rows.length > 0) await setEditions(userId, entry.id, withFormats(rows, entry.bookId, formats), tx);
}

// After formats of one edition were added, by an import or an add.
export async function addEditionFormats(userId: string, userBookId: string, bookId: string, formats: BookFormat[], tx: Tx) {
  const rows = await findEditions(userId, userBookId, tx);
  if (rows.length > 0) await setEditions(userId, userBookId, addFormatsTo(rows, bookId, formats), tx);
}

// Saves an entry's editions, with the formats and list that follow from them.
async function saveEditions(userId: string, before: UserBookEntry, editions: EntryEdition[], tx: Tx) {
  const after = changeFormats(before, allFormats(editions));
  await storeEditions(userId, before.id, editions, tx);
  await libraryModel.updateUserBookState(userId, before.id, after, tx);
  await recordTbrChanges(userId, [{ userBookId: before.id, before, after }], tx);
}

// Makes one entry of two, with the reads, days read, squares and formats of both. `details` is
// everything else it holds.
export async function mergeInto(userId: string, keep: EntryToReplace, drop: EntryToReplace, editions: EntryEdition[], details: MergedEntry, tx: Tx) {
  const merged = { ...details, formats: allFormats(editions) };
  await moveSeriesBook(userId, drop.id, keep.id, tx);
  await joinOpenReads(userId, keep.id, drop.id, tx);
  await readModel.moveReads(userId, drop.id, keep.id, tx);
  await moveReplacedBooks(userId, drop.id, keep.id, tx);
  await libraryModel.updateMergedUserBook(userId, keep.id, merged, tx);
  // First, since a book is in one entry only.
  await libraryModel.deleteUserBook(userId, drop.id, tx);
  await storeEditions(userId, keep.id, editions, tx);
  await recordTbrChanges(
    userId,
    [
      { userBookId: drop.id, before: drop, after: null },
      { userBookId: keep.id, before: keep, after: merged },
    ],
    tx,
  );
}

// Remembers a book taken off an entry, so an import doesn't bring it back, and deletes it if
// it was the reader's own document.
async function letGo(userId: string, userBookId: string, book: { id: string; ownerId: string | null; dedupeKey: string }, tx: Tx) {
  await createReplacedBook(userId, { userBookId, bookId: book.ownerId ? null : book.id, dedupeKey: book.dedupeKey }, tx);
  if (book.ownerId) await deletePrivateBook(userId, book.id, tx);
}

// The entry, and the one that has `bookId` when it's another, both held until the change is
// saved.
async function holdEntries(userId: string, userBookId: string, bookId: string, tx: Tx) {
  const holder = await libraryModel.findUserBookByBookId(userId, bookId, tx);
  const other = holder && holder.id !== userBookId ? holder : null;
  await libraryModel.lockUserBooks(userId, other ? [userBookId, other.id] : [userBookId], tx);
  const entry = await libraryModel.findEntryToReplace(userId, userBookId, tx);
  if (!entry) throw new NotFoundError(NOT_IN_LIBRARY);
  if (entry.bookId === bookId) throw new ValidationError(SAME_EDITION);
  return { entry, existing: other && (await libraryModel.findEntryToReplace(userId, other.id, tx)) };
}

// Swaps the book behind a library entry. The entry itself moves, so its list, reads, dates
// and squares stay. When the reader has the new book too, that entry stays instead, with
// what both had. `edits` is what happens to their own cover, authors, publisher and pages; without a
// choice they stay, except over those of an entry they already have. Returns the id of the
// entry that has it all.
export async function replaceBook(userId: string, userBookId: string, bookId: string, tx: Tx, edits?: boolean) {
  const { entry, existing } = await holdEntries(userId, userBookId, bookId, tx);
  const editions = swapEdition(await loadEditions(userId, entry, tx), entry.bookId, bookId);

  if (existing) {
    const joined = joinEditions(await loadEditions(userId, existing, tx), editions);
    await mergeInto(userId, existing, entry, joined, mergedEntry(existing, entry, edits ?? false), tx);
  } else {
    await libraryModel.changeUserBookBook(userId, entry.id, bookId, tx);
    await storeEditions(userId, entry.id, mainFirst(editions, bookId), tx);
    if (edits === false) await libraryModel.clearOwnDetails(userId, entry.id, tx);
  }
  const id = existing?.id ?? entry.id;
  await letGo(userId, id, entry.book, tx);
  return id;
}

// Keeps another edition beside the ones a book has. An entry the reader has for it becomes
// part of this one, with its reads.
async function addEdition(userId: string, userBookId: string, bookId: string, formats: BookFormat[], tx: Tx) {
  const { entry, existing } = await holdEntries(userId, userBookId, bookId, tx);
  const editions = await loadEditions(userId, entry, tx);
  if (editions.some((edition) => edition.bookId === bookId)) throw new ValidationError(ALREADY_EDITION);

  if (existing) {
    const joined = joinEditions(editions, await loadEditions(userId, existing, tx));
    await mergeInto(userId, entry, existing, addFormatsTo(joined, bookId, formats), mergedEntry(entry, existing, false), tx);
  } else {
    await saveEditions(userId, entry, [...editions, { bookId, formats, language: null }], tx);
  }
}

// The entry held for a change to one of its editions, with all of them.
async function holdEdition(userId: string, userBookId: string, bookId: string, tx: Tx) {
  await libraryModel.lockUserBook(userId, { id: userBookId }, tx);
  const entry = await libraryModel.findUserBook(userId, userBookId, tx);
  if (!entry) throw new NotFoundError(NOT_IN_LIBRARY);
  const editions = await loadEditions(userId, entry, tx);
  if (!editions.some((edition) => edition.bookId === bookId)) throw new NotFoundError(NO_EDITION);
  return { entry, editions };
}

async function showEdition(userId: string, userBookId: string, bookId: string, keepEdits: boolean, tx: Tx) {
  const { entry, editions } = await holdEdition(userId, userBookId, bookId, tx);
  if (entry.bookId === bookId) return;
  await libraryModel.changeUserBookBook(userId, entry.id, bookId, tx);
  await setEditions(userId, entry.id, mainFirst(editions, bookId), tx);
  if (!keepEdits) await libraryModel.clearOwnDetails(userId, entry.id, tx);
}

// Makes one of a book's editions the main one, which is shown everywhere.
export const makeMainEdition = (userId: string, userBookId: string, bookId: string, keepEdits: boolean) =>
  transaction((tx) => showEdition(userId, userBookId, bookId, keepEdits, tx));

export function updateEdition(userId: string, userBookId: string, bookId: string, details: { formats: BookFormat[]; language: string | null }) {
  return transaction(async (tx) => {
    const { entry, editions } = await holdEdition(userId, userBookId, bookId, tx);
    const changed = editions.map((edition) => (edition.bookId === bookId ? { ...edition, ...details } : edition));
    await saveEditions(userId, entry, changed, tx);
  });
}

export function removeEdition(userId: string, userBookId: string, bookId: string) {
  return transaction(async (tx) => {
    const { entry, editions } = await holdEdition(userId, userBookId, bookId, tx);
    if (entry.bookId === bookId) throw new ValidationError("Make another edition the main one first.");
    const removed = (await findEditionsWithBooks(userId, userBookId, tx)).find((edition) => edition.bookId === bookId);
    await saveEditions(userId, entry, editions.filter((edition) => edition.bookId !== bookId), tx);
    if (removed) await letGo(userId, entry.id, removed.book, tx);
  });
}

// Every edition of a book, for its page: the main one first, with the reader's own details.
export async function listEditions(
  userId: string,
  entry: { id: string; bookId: string; formats: BookFormat[]; book: BookEditionRow["book"] } & Omit<OwnDetails, "authorSearch">,
): Promise<BookEditionDetails[]> {
  const rows = await findEditionsWithBooks(userId, entry.id);
  const editions = rows.length > 0 ? rows : [{ bookId: entry.bookId, formats: entry.formats, language: null, book: entry.book }];
  return editions.map(({ bookId, formats, language, book }) => {
    const main = bookId === entry.bookId;
    const details = withBlanksFilled(book);
    return {
      ...details,
      ...(main && {
        authors: entry.authors.length ? entry.authors : details.authors,
        coverUrl: entry.coverUrl ?? details.coverUrl,
        pageCount: entry.pageCount ?? details.pageCount,
        publisher: shownPublisher(entry.publisher, book) ?? undefined,
      }),
      language: language ?? details.language,
      isbn13: book.isbn13 ?? undefined,
      bookId,
      main,
      formats,
    };
  });
}

// The book the reader has in place of one they replaced, for imports. Null when they never
// replaced it, or have it again.
export async function findReplacement(userId: string, replaced: { bookId: string } | { bookId: null; dedupeKey: string }, tx: Tx) {
  if (replaced.bookId && (await libraryModel.findUserBookByBookId(userId, replaced.bookId, tx))) return null;
  return (await findReplacedBook(userId, replaced, tx))?.userBook.bookId ?? null;
}

async function lookUpEdition(edition: EditionChoice): Promise<FoundLookup> {
  if ("isbn" in edition) {
    const lookup = await lookupIsbn(edition.isbn);
    if (lookup.found === "none") throw new NotFoundError("We couldn't find a book with that ISBN.");
    return lookup;
  }
  const metadata = await lookupById(edition.source, edition.sourceId);
  if (!metadata) throw new NotFoundError("That book is no longer available. Try searching again.");
  return { found: "provider", metadata };
}

const text = (value?: string | number | null) => (value === undefined || value === null ? "" : String(value));

const shownWith = (own: OwnDetails, details: FoundDetails) => ({
  publisher: text(own.publisher ?? details.publisher),
  authors: (own.authors.length ? own.authors : details.authors).join("; "),
  pageCount: text(own.pageCount ?? details.pageCount),
  coverUrl: text(own.coverUrl ?? details.coverUrl),
});

// What the edition is and what replacing the book with it would change, to show before
// anything is saved.
export async function previewEdition(userId: string, userBookId: string, edition: EditionChoice): Promise<EditionPreview> {
  const entry = await libraryModel.findEntryToReplace(userId, userBookId);
  if (!entry) throw new NotFoundError(NOT_IN_LIBRARY);
  const lookup = await lookUpEdition(edition);
  const metadata = lookup.found === "provider" ? lookup.metadata : null;
  const catalog = lookup.found === "catalog" ? lookup.book : await findEdition(lookup.metadata, entry.bookId);
  if (catalog?.id === entry.bookId) throw new ValidationError(SAME_EDITION);

  const inLibrary = catalog && (await libraryModel.findUserBookByBookId(userId, catalog.id));
  const alreadyEdition = inLibrary?.id === entry.id;
  const existing = inLibrary && !alreadyEdition ? await libraryModel.findEntryToReplace(userId, inLibrary.id) : null;
  const details = catalog ? withBlanksFilled(catalog, metadata) : lookup.found === "provider" ? lookup.metadata : null;
  if (!details) throw new NotFoundError(NOT_IN_LIBRARY);

  const now = withBlanksFilled(entry.book);
  const sides = {
    now: { ...describe(now, entry.book.isbn13), ...shownWith(entry, now) },
    next: { ...describe(details, catalog?.isbn13 ?? metadata?.isbn13), ...shownWith(detailsAfter(entry, false, existing ?? undefined), details) },
  };
  const { status, formats } = existing ? mergedState(existing, entry) : entry;
  return {
    ...sides,
    // The same edition, with the reader's own details from now.
    nextWithEdits: { ...sides.next, ...shownWith(detailsAfter(entry, true, existing ?? undefined), details) },
    hasEdits: entry.authors.length > 0 || entry.pageCount !== null || entry.coverUrl !== null || entry.publisher !== null,
    status,
    formats,
    reads: entry.readThroughs.length + (existing?.readThroughs.length ?? 0),
    merges: existing ? { status: existing.status, repeated: repeatedReads(existing.readThroughs, entry.readThroughs) } : undefined,
    alreadyEdition,
  };
}

const describe = (details: FoundDetails, isbn13?: string | null) => ({
  title: details.title,
  subtitle: text(details.subtitle),
  publishedYear: text(details.publishedYear),
  language: text(details.language),
  isbn13: text(isbn13),
});

// Adds the edition the reader picked, or replaces the book with it. It's looked up again here
// so the catalog only holds what a provider said.
export async function saveEdition(userId: string, userBookId: string, edition: EditionChoice, change: EditionChange) {
  const lookup = await lookUpEdition(edition);
  const metadata = lookup.found === "provider" ? lookup.metadata : undefined;
  const saved = await transaction(async (tx) => {
    const entry = await libraryModel.findUserBook(userId, userBookId, tx);
    if (!entry) throw new NotFoundError(NOT_IN_LIBRARY);
    const book = lookup.found === "catalog" ? lookup.book : await findOrCreateEdition(lookup.metadata, entry.bookId, tx);
    if (change.mode === "REPLACE") {
      return { userBookId: await replaceBook(userId, userBookId, book.id, tx, change.keepEdits), book };
    }
    await addEdition(userId, userBookId, book.id, change.formats, tx);
    if (change.main) await showEdition(userId, userBookId, book.id, change.keepEdits, tx);
    return { userBookId, book };
  });
  if (metadata) {
    await fillMissingIsbn(saved.book, metadata);
    await fillMissingDetails(saved.book, metadata);
  }
  return { ...saved, metadata };
}
