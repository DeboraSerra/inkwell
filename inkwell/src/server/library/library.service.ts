import "server-only";
import { type BookFormat, DatePrecision, ReadingStatus, ReadOutcome, UserBookSource } from "@/generated/prisma/enums";
import { fillMissingDescription, fillMissingDetails, fillMissingIsbn, findExistingBook, findOrCreateManualBook, findOrCreateMetadataBook, findTopicIds } from "@/server/books/book.service";
import { authorSearchText, dedupeKey, normalizeAuthor, normalizeAuthorName, normalizeTagText, normalizeTitle, tagSearchText } from "@/server/books/dedupe";
import { transaction } from "@/server/db";
import { deletePrivateBook } from "@/server/books/book.model";
import { NotFoundError, ValidationError } from "@/server/errors";
import { findPendingBookIds } from "@/server/enrichment/enrichment.model";
import { enrichBook } from "@/server/enrichment/enrichment.service";
import { lookupById, lookupIsbn, searchBooks } from "@/server/metadata/metadata.service";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";
import { moveSeriesBook } from "@/server/series/tracked-series.model";
import { recordTbrChanges } from "@/server/tbr/tbr.service";
import type { BookChange } from "@/types/tbr.type";
import * as libraryModel from "./library.model";
import * as readModel from "./read-through.model";
import { canTransition, changeFormats, initialState, notStartedStatusFor, readChangeFor } from "./status.rules";
import { toDateValues, toEditedReadFields, toReadFields } from "./partial-date.rules";
import type { BookDetails, EnrichableBook, IsbnPreview, IsbnPreviewResult, ProviderRef, ReplaceableDocument, SearchResult, ShelfBook, ShelfRead, LibraryCopy } from "@/types/books.type";
import { matchDocuments, titleSpellings } from "./document-match.rules";
import { catalogTopics, readerTopics, shownTopics, topicEdits, topicsInUse } from "./book-topics.rules";
import { sortByAcquired } from "./acquired-order.rules";
import { finishedYears } from "./finished-years.rules";
import { heartedFirst } from "./hearted-order.rules";
import { sortByLength } from "./length-order.rules";
import { sortByLastFinished, sortReads, sortReadsByTime } from "./read-order.rules";
import { parsePageSize } from "./shelf-filters";
import type { ManualBookDetails } from "@/types/books.type";
import type { PartialDate, ReadDates } from "@/types/dates.type";
import type { ActedOn, AddBookInput, LibraryCatalogRow, JustAddedBook, ReadEdit, TopicChoice, TopicRows, BookEdit, FoundLookup, LookupChoices, OwnDocument, PastRead, ReadChange, ReadingState, ReaderDetails, ShownDetails, SkippedBook, StoredRead, UserBookEntry, UserBookFilters } from "@/types/library.type";
import type { BookMetadata } from "@/types/metadata.type";
import type { Tx } from "@/types/server.type";
import type { PageSize, ShelfSort } from "@/types/shelf.type";

// Every function takes the signed-in user's id first.

const DEFAULT_SHELF_PAGE_SIZE: PageSize = 30;

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const MAX_BULK_BOOKS = 30;

const NOT_IN_LIBRARY = "Book not found in your library";

// Joins the caller's transaction if there is one, or starts a new one.
const inTransaction = <T>(tx: Tx | undefined, fn: (tx: Tx) => Promise<T>) =>
  tx ? fn(tx) : transaction(fn);

// The reader's book, held until the change is saved: what it was before decides
// what is recorded.
async function findToChange(userId: string, userBookId: string, tx: Tx) {
  await libraryModel.lockUserBook(userId, { id: userBookId }, tx);
  const current = await libraryModel.findUserBook(userId, userBookId, tx);
  if (!current) throw new NotFoundError(NOT_IN_LIBRARY);
  return current;
}

// Saves a book's list and formats, and what that does to the TBR.
async function saveState(userId: string, before: ReadingState & { id: string }, after: ReadingState, tx: Tx) {
  const updated = await libraryModel.updateUserBookState(userId, before.id, after, tx);
  await recordTbrChanges(userId, [{ userBookId: before.id, before, after }], tx);
  return updated;
}

const CREATED = "created";

// Applies status-change effects to the read history in a fixed number of
// queries however many books move, so a bulk move fits in one transaction.
// `at` is when it happened, or null when that isn't known. Returns, per book,
// the read the change acted on, so dates given with the change go to it.
async function applyReadChanges(
  userId: string,
  changes: { userBookId: string; change: ReadChange }[],
  at: Date | null,
  tx: Tx,
  dates: ReadDates = {},
): Promise<ActedOn> {
  const actedOn: ActedOn = new Map();
  const idsFor = (...kinds: ReadChange[]) =>
    changes.filter(({ change }) => kinds.includes(change)).map(({ userBookId }) => userBookId);

  const toClose = idsFor("closeFinished", "closeDnf");
  const existing = toClose.length ? await readModel.findChangeableReads(userId, toClose, tx) : [];
  // Newest first, so a later read of the same book never replaces the first match.
  const latest = (userBookId: string) => existing.find((read) => read.userBookId === userBookId);

  const closeAs = async (ids: string[], outcome: "FINISHED" | "DNF") => {
    for (const id of ids) {
      const open = latest(id);
      if (open) actedOn.set(id, open.id);
    }
    const readIds = ids.flatMap((id) => latest(id)?.id ?? []);
    if (readIds.length) await readModel.closeReads(userId, readIds, outcome, at, tx);
    return ids
      .filter((id) => !latest(id))
      .map((userBookId) => ({ userBookId, endedAt: at, outcome }));
  };
  const closedWithoutOpenRead = [
    ...(await closeAs(idsFor("closeFinished"), "FINISHED")),
    ...(await closeAs(idsFor("closeDnf"), "DNF")),
  ];


  const discard = idsFor("discardOpen");
  if (discard.length) await readModel.deleteOpenReads(userId, discard, tx);

  const known = toReadFields(dates);
  const newReads = [
    ...idsFor("open").map((userBookId) => ({ userBookId, startedAt: at, ...known })),
    ...idsFor("addFinished").map((userBookId) => ({ userBookId, endedAt: at, outcome: "FINISHED" as const, ...known })),
    ...idsFor("addDnf").map((userBookId) => ({ userBookId, endedAt: at, outcome: "DNF" as const, ...known })),
    ...closedWithoutOpenRead,
  ];
  if (newReads.length) await readModel.createReads(newReads, tx);
  for (const { userBookId } of newReads) actedOn.set(userBookId, CREATED);
  return actedOn;
}

// Only real differences from what the reader was shown are kept as theirs, so
// later catalog fixes still reach the book. Empty means the catalog's.
function readerDetails(
  edit: { authors?: string[]; pageCount?: number; coverUrl?: string },
  shown: ShownDetails,
): ReaderDetails {
  const authors = edit.authors && !sameList(edit.authors, shown.authors) ? edit.authors : [];
  return {
    authors,
    authorSearch: authorSearchText(authors),
    pageCount: edit.pageCount === undefined || edit.pageCount === shown.pageCount ? null : edit.pageCount,
    coverUrl: edit.coverUrl === undefined || edit.coverUrl === shown.coverUrl ? null : edit.coverUrl,
  };
}

// What a looked-up book's preview showed: the catalog's details, with its
// blanks filled from the provider's record (see previewLookup).
const shownDetails = (book: ShownDetails, metadata?: BookMetadata): ShownDetails => ({
  authors: book.authors.length ? book.authors : (metadata?.authors ?? []),
  pageCount: book.pageCount ?? metadata?.pageCount ?? null,
  coverUrl: book.coverUrl || metadata?.coverUrl || null,
});

// The earliest known date is when the book became the reader's, so a later
// date (another format bought since) never replaces an earlier one.
const isEarlierAcquired = (current: Date | null, candidate?: PartialDate) =>
  candidate !== undefined && (current === null || candidate.date.getTime() < current.getTime());

const acquiredOf = (book: { acquiredAt: Date | null; acquiredAtPrecision: DatePrecision }): PartialDate | undefined =>
  book.acquiredAt ? { date: book.acquiredAt, precision: book.acquiredAtPrecision } : undefined;

const acquiredFields = (acquired?: PartialDate) => ({
  acquiredAt: acquired?.date ?? null,
  acquiredAtPrecision: acquired?.precision ?? DatePrecision.DAY,
});

// Adding a book already in the library only ever adds formats, and an
// acquired date when it has none or the new one is earlier. Its status, source,
// reads and place on the shelf (addedAt) are never overwritten, except that
// gaining a first format moves a Wishlist book to TBR.
function addFormats(
  userId: string,
  bookId: string,
  formats: BookFormat[],
  outerTx?: Tx,
  acquired?: PartialDate,
) {
  return inTransaction(outerTx, async (tx) => {
    await libraryModel.lockUserBook(userId, { bookId }, tx);
    let current = await libraryModel.findUserBookByBookId(userId, bookId, tx);
    if (!current) throw new NotFoundError(NOT_IN_LIBRARY);
    if (isEarlierAcquired(current.acquiredAt, acquired)) {
      current = await libraryModel.updateAcquired(userId, current.id, acquiredFields(acquired), tx);
    }
    const next = changeFormats(current, [...current.formats, ...formats]);
    if (next.formats.length === current.formats.length) return current;
    return saveState(userId, current, next, tx);
  });
}

// Throws InvalidTransitionError for a status that doesn't fit the formats.
// A book already in the library keeps its length, as it keeps its status and
// dates: adding again only adds formats.
export async function addBookToLibrary(userId: string, input: AddBookInput, outerTx?: Tx) {
  const { bookId, formats, source, status, at, dates, audioMinutes, pastReads, acquired, details } = input;
  const existing = await libraryModel.findUserBookByBookId(userId, bookId, outerTx);
  if (existing) return { userBook: await addFormats(userId, bookId, formats, outerTx, acquired), created: false };

  const { readChange, ...state } = initialState(formats, status);
  const created = await inTransaction(outerTx, async (tx) => {
    const userBook = await libraryModel.createUserBook(
      { userId, bookId, source, audioMinutes, ...(acquired && acquiredFields(acquired)), ...details, ...state },
      tx,
    );
    if (userBook) {
      const change = { userBookId: userBook.id, change: readChange };
      await applyReadChanges(userId, [change], at === undefined ? new Date() : at, tx, dates);
      if (state.status === ReadingStatus.FINISHED && pastReads?.length) {
        await savePastReads(userId, userBook.id, pastReads.filter(({ id }) => !id), tx);
      }
      await recordTbrChanges(userId, [{ userBookId: userBook.id, before: null, after: state }], tx);
    }
    return userBook;
  });
  if (created) return { userBook: created, created: true };

  // Another request added the same book at the same moment.
  return { userBook: await addFormats(userId, bookId, formats, outerTx, acquired), created: false };
}

// Reads, or days read whose read is gone, which deleting a document would lose.
const hasHistory = ({ _count }: OwnDocument) => _count.readThroughs + _count.sessions > 0;

// Swaps one of the reader's own documents for the public book they found
// (8.3b). The library entry moves to that book, so its list, reads, dates and
// the reader's own edits stay. When the reader has the public book too, its
// entry stays instead and takes the document's formats and earlier acquired
// date; a document with reads of its own is then left alone, so none are lost.
// The private book goes once nothing uses it. Returns whether it was replaced.
async function replaceDocument(userId: string, documentId: string, bookId: string, tx: Tx) {
  await libraryModel.lockUserBook(userId, { id: documentId }, tx);
  const document = await libraryModel.findOwnDocument(userId, documentId, tx);
  if (!document) throw new NotFoundError("That document is no longer in your library. Look the book up again.");
  const existing = await libraryModel.findUserBookByBookId(userId, bookId, tx);
  if (existing) {
    if (hasHistory(document)) return false;
    // Its squares in the series tracker go to the book that stays.
    await moveSeriesBook(userId, document.id, existing.id, tx);
    await libraryModel.deleteUserBook(userId, document.id, tx);
    await recordTbrChanges(userId, [{ userBookId: document.id, before: document, after: null }], tx);
    await addFormats(userId, bookId, document.formats, tx, acquiredOf(document));
  } else {
    await libraryModel.changeUserBookBook(userId, document.id, bookId, tx);
  }
  await deletePrivateBook(userId, document.bookId, tx);
  return true;
}

// Adds a typed-in book, reusing the catalog entry if the book is already known.
// Dates are only the ones the user gave, so a read can have none.
export function addManualBook(
  userId: string,
  details: ManualBookDetails,
  formats: BookFormat[],
  status?: ReadingStatus,
  dates?: ReadDates,
  audioMinutes?: number,
  pastReads?: PastRead[],
  acquired?: PartialDate,
) {
  return transaction(async (tx) => {
    const book = await findOrCreateManualBook(details, tx);
    const added = await addBookToLibrary(
      userId,
      { bookId: book.id, formats, source: UserBookSource.MANUAL, status, at: null, dates, audioMinutes, pastReads, acquired },
      tx,
    );
    return { ...added, book };
  });
}

const libraryCopy = (book: Pick<OwnDocument, "status" | "formats" | "acquiredAt" | "acquiredAtPrecision">): LibraryCopy => ({
  status: book.status,
  formats: book.formats,
  acquiredValues: toDateValues("acquired", book.acquiredAt, book.acquiredAtPrecision),
});

// What the reader has once the document is replaced, as replaceDocument
// leaves it: `existing` is their entry for the public book, if any.
function copyAfterReplacing(document: OwnDocument, existing: UserBookEntry | null): LibraryCopy {
  if (!existing) return libraryCopy(document);
  const acquired = isEarlierAcquired(existing.acquiredAt, acquiredOf(document)) ? document : existing;
  return libraryCopy({
    ...changeFormats(existing, [...existing.formats, ...document.formats]),
    acquiredAt: acquired.acquiredAt,
    acquiredAtPrecision: acquired.acquiredAtPrecision,
  });
}

// The reader's own documents this found book can replace (8.3b).
async function findReplaceable(
  userId: string,
  found: { title: string; subtitle?: string; authors: string[] },
  existing: UserBookEntry | null,
) {
  if (!normalizeTitle(found.title)) return { close: [] };
  const documents = await libraryModel.findOwnDocuments(userId, titleSpellings(found.title));
  // One with reads of its own isn't merged into an entry the reader has.
  return matchDocuments(
    found,
    existing ? documents.filter((document) => !hasHistory(document)) : documents,
  );
}

// What adding this book would add. A provider's book that matches a catalog
// book by title and author shows the catalog's details, since adding reuses
// that book unchanged; and a book already in the library shows the reader's
// own cover, authors and pages first. A document of the reader's that is this
// book is replaced by it, and close matches are for the reader to decide.
async function previewLookup(userId: string, lookup: FoundLookup): Promise<IsbnPreview> {
  const metadata = lookup.found === "provider" ? lookup.metadata : null;
  const match = lookup.found === "catalog" ? lookup.book : await findExistingBook(lookup.metadata);
  const catalog = match && !match.ownerId ? match : null;
  const userBook = catalog ? await libraryModel.findUserBookByBookId(userId, catalog.id) : null;

  // A catalog book's blanks show what the provider's record would fill them
  // with, as adding does (fillMissingDetails).
  const details = catalog
    ? {
        title: catalog.title,
        subtitle: catalog.subtitle || metadata?.subtitle,
        authors: catalog.authors.length ? catalog.authors : (metadata?.authors ?? []),
        coverUrl: catalog.coverUrl || metadata?.coverUrl,
        pageCount: catalog.pageCount ?? metadata?.pageCount,
        publishedYear: catalog.publishedYear ?? metadata?.publishedYear,
        publisher: catalog.publisher || metadata?.publisher,
      }
    : // A catalog lookup always has a shared book, so only a provider's gets here.
      (metadata as BookMetadata);

  const { perfect, close } = await findReplaceable(userId, details, userBook);
  const replaceable = (document: OwnDocument): ReplaceableDocument => ({
    id: document.id,
    title: document.book.title,
    authors: document.authors.length ? document.authors : document.book.authors,
    copy: copyAfterReplacing(document, userBook),
  });
  const replaces = perfect && replaceable(perfect);
  const mine = userBook ?? perfect;

  return {
    isbn13: (catalog?.isbn13 ?? metadata?.isbn13) || undefined,
    title: details.title,
    subtitle: details.subtitle,
    authors: mine?.authors.length ? mine.authors : details.authors,
    coverUrl: mine?.coverUrl ?? details.coverUrl,
    pageCount: mine?.pageCount ?? details.pageCount,
    publishedYear: details.publishedYear,
    publisher: details.publisher,
    from: catalog ? "CATALOG" : (metadata?.source ?? "CATALOG"),
    inLibrary: replaces?.copy ?? (userBook ? libraryCopy(userBook) : undefined),
    replaces,
    closeDocuments: close.length > 0 ? close.map(replaceable) : undefined,
  };
}

export async function previewIsbn(userId: string, isbn: string): Promise<IsbnPreviewResult> {
  const lookup = await lookupIsbn(isbn);
  if (lookup.found === "none") return { found: false, isbn13: lookup.isbn13 };
  const preview = await previewLookup(userId, lookup);
  // The ISBN asked for, even when the matched catalog book has none yet.
  const isbn13 = (lookup.found === "catalog" ? lookup.book.isbn13 : lookup.metadata.isbn13) ?? "";
  return { found: true, preview: { ...preview, isbn13 } };
}

// A search result, shown the way an ISBN lookup is, from the exact record the
// reader picked. Never by its ISBN: several records can share one, and the
// ISBN lookup may answer with another, poorer one (Alchemised's has no
// authors). The record's ISBN still matches a book already in the catalog.
export async function previewSearchResult(userId: string, ref: ProviderRef) {
  const metadata = await lookupById(ref.source, ref.sourceId);
  if (!metadata) throw new NotFoundError("That book is no longer available. Try searching again.");
  return { ...(await previewLookup(userId, { found: "provider", metadata })), ref };
}

// Searches the providers and marks the results the reader already has, by
// ISBN or by title and authors, in one query. Private books only ever match
// their owner's own library, which is the only one looked at here.
export async function searchForLibrary(userId: string, query: string): Promise<SearchResult[]> {
  const results = await searchBooks(query);
  if (results.length === 0) return [];
  const keys = results.map((result) => dedupeKey(result.title, result.authors));
  const isbns = results.flatMap((result) => result.isbn13 ?? []);
  const owned = await libraryModel.findUserBooksMatching(userId, { isbn13s: isbns, dedupeKeys: keys });

  return results.map((result, index) => {
    const matches = owned.filter(
      ({ book }) => (result.isbn13 && book.isbn13 === result.isbn13) || book.dedupeKey === keys[index],
    );
    // The published book first, when the reader has it and a document of it.
    const mine = matches.find(({ book }) => !book.ownerId) ?? matches.at(0);
    return {
      source: result.source,
      sourceId: result.sourceId,
      title: result.title,
      subtitle: result.subtitle,
      authors: result.authors,
      coverUrl: result.coverUrl,
      publishedYear: result.publishedYear,
      isbn13: result.isbn13,
      inLibrary: mine?.status,
      isDocument: Boolean(mine?.book.ownerId),
    };
  });
}

// Adds a book by ISBN. The book's details always come from the server's own
// lookup, never from the request, so the shared catalog only holds what a
// provider said. The lookup runs before the transaction, so no network call
// holds it open.
export async function addBookByIsbn(userId: string, isbn: string, choices: LookupChoices) {
  const { formats, status, dates, audioMinutes, pastReads, acquired, documentId, source = UserBookSource.ISBN } = choices;
  const lookup = await lookupIsbn(isbn);
  if (lookup.found === "none") throw new NotFoundError("We couldn't find a book with that ISBN.");

  const added = await transaction(async (tx) => {
    const metadata = lookup.found === "provider" ? lookup.metadata : undefined;
    const book = lookup.found === "catalog" ? lookup.book : await findOrCreateMetadataBook(lookup.metadata, tx);
    const details = readerDetails(choices, shownDetails(book, metadata));
    const replaced = documentId ? await replaceDocument(userId, documentId, book.id, tx) : false;
    const result = await addBookToLibrary(
      userId,
      { bookId: book.id, formats, source, status, at: null, dates, audioMinutes, pastReads, acquired, details },
      tx,
    );
    return { ...result, book, replaced };
  });
  if (lookup.found === "provider") {
    await fillMissingIsbn(added.book, lookup.metadata);
    await fillMissingDetails(added.book, lookup.metadata);
  }
  // The record it was found with, for saving the synopsis after the add.
  return { ...added, metadata: lookup.found === "provider" ? lookup.metadata : undefined };
}

// Adds a search result by the record the reader picked, looked up again here
// so the catalog only holds what the provider said. It dedupes like any
// provider book: by ISBN if the record has one, then by title and authors.
export async function addBookFromProvider(userId: string, ref: ProviderRef, choices: LookupChoices) {
  const { formats, status, dates, audioMinutes, pastReads, acquired, documentId } = choices;
  const metadata = await lookupById(ref.source, ref.sourceId);
  if (!metadata) throw new NotFoundError("That book is no longer available. Try searching again.");

  const added = await transaction(async (tx) => {
    const book = await findOrCreateMetadataBook(metadata, tx);
    const details = readerDetails(choices, shownDetails(book, metadata));
    const replaced = documentId ? await replaceDocument(userId, documentId, book.id, tx) : false;
    const result = await addBookToLibrary(
      userId,
      {
        bookId: book.id,
        formats,
        source: UserBookSource.SEARCH,
        status,
        at: null,
        dates,
        audioMinutes,
        pastReads,
        acquired,
        details,
      },
      tx,
    );
    return { ...result, book, replaced };
  });
  await fillMissingIsbn(added.book, metadata);
  await fillMissingDetails(added.book, metadata);
  return { ...added, metadata };
}

// Runs after an add's response is sent (see the controllers): saves the
// shared book's synopsis if it has none, then enriches it once, so the
// enrichment can use the synopsis. Never throws, so it can't fail an add.
export async function finishAdd(userId: string, added: JustAddedBook) {
  await fillMissingDescription(added.book, added.metadata);
  await enrichAddedBook(userId, added.book);
}

// Private books are never sent to the AI. A failure or the rate limit leaves
// the book for the backlog job (5b4), which picks up every unenriched book.
async function enrichAddedBook(userId: string, book: EnrichableBook) {
  if (book.ownerId || book.aiEnrichedAt) return;
  try {
    await consumeRateLimit(userId, "AI_ENRICH");
    await enrichBook(book.id);
  } catch (error) {
    console.warn("Enriching a just-added book failed; the backlog job will retry it", error);
  }
}

function toArray<T extends string>(value: T | T[] | undefined): T[] | undefined {
  if (value === undefined) return undefined;
  return Array.isArray(value) ? value : [value];
}

// "acquired-asc" → by purchase date, oldest first.
const toSortOrder = (sort?: ShelfSort) => {
  if (!sort) return undefined;
  const [by, direction] = sort.split("-") as ["added" | "acquired" | "title" | "read" | "length", "asc" | "desc"];
  return { by, direction };
};

// The orders the database runs itself; ordering by read dates, length or
// purchase date (which falls back to the added date) is done here.
const databaseOrder = (sort?: ShelfSort) => {
  const order = toSortOrder(sort);
  return order?.by === "added" || order?.by === "title" ? { by: order.by, direction: order.direction } : undefined;
};

// Every matching book in order, for the orders the database can't run.
async function orderInMemory(userId: string, filters: UserBookFilters, sort?: ShelfSort) {
  const order = toSortOrder(sort);
  if (order?.by === "read") {
    const rows = await libraryModel.listUserBookReadDates(userId, toUserBookFilter(filters));
    // With a year picked, a later reread doesn't change a book's place in it.
    const { year } = filters;
    const inYear = year
      ? rows.map((row) => ({ ...row, readThroughs: row.readThroughs.filter(({ endedAt }) => endedAt?.getUTCFullYear() === year) }))
      : rows;
    return sortByLastFinished(inYear, order.direction);
  }
  if (order?.by === "length") {
    return heartedFirst(
      sortByLength(await libraryModel.listUserBookLengths(userId, toUserBookFilter(filters)), order.direction),
    );
  }
  if (order?.by === "acquired") {
    return heartedFirst(
      sortByAcquired(await libraryModel.listUserBookAcquiredDates(userId, toUserBookFilter(filters)), order.direction),
    );
  }
  return undefined;
}

const toUserBookFilter = (filters: UserBookFilters) => {
  const text = filters.search?.trim();
  return {
    status: toArray(filters.status),
    formats: filters.formats?.length ? filters.formats : undefined,
    owned: filters.owned || undefined,
    source: filters.source,
    search: text
      ? {
          text,
          normalized: normalizeTitle(text),
          author: normalizeAuthorName(text),
          surname: normalizeAuthor(text),
          tag: normalizeTagText(text).replaceAll("|", " "),
        }
      : undefined,
    genres: filters.genres?.length ? filters.genres : undefined,
    tropes: filters.tropes?.length ? filters.tropes : undefined,
    finishedIn: filters.year,
  };
};

export function listUserBooks(userId: string, filters: UserBookFilters = {}) {
  return libraryModel.listUserBooks(userId, {
    ...toUserBookFilter(filters),
    sort: databaseOrder(filters.sort),
    take: Math.min(Math.max(filters.take ?? DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE),
    cursor: filters.cursor,
    skip: filters.skip,
  });
}

const latestReadValues = (read?: {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
}) =>
  read
    ? {
        ...toDateValues("started", read.startedAt, read.startedAtPrecision),
        ...toDateValues("ended", read.endedAt, read.endedAtPrecision),
      }
    : {};

// A reader's genre, trope and tags, stored only where they differ from what the
// catalog shows (topicEdits). Names are checked against the curated lists.
async function readerTopicFields(topics: TopicChoice, book: TopicRows, tx: Tx) {
  const catalog = shownTopics(
    { genre: null, genreEdited: false, trope: null, tropeEdited: false, tags: [], tagsEdited: false },
    catalogTopics(book),
  );
  const edits = topicEdits(topics, catalog);
  const { genreId, tropeId } = await findTopicIds({ genre: edits.genre.name, trope: edits.trope.name }, tx);
  return {
    genreId,
    genreEdited: edits.genre.edited,
    tropeId,
    tropeEdited: edits.trope.edited,
    tags: edits.tags.tags,
    tagsEdited: edits.tags.edited,
    tagSearch: tagSearchText(edits.tags.tags),
  };
}

// Only the dates that are known, each with how much of it is known.
const toShelfRead = (read?: StoredRead): ShelfRead | null =>
  read
    ? {
        ...(read.startedAt && { started: { date: read.startedAt, precision: read.startedAtPrecision } }),
        ...(read.endedAt && { ended: { date: read.endedAt, precision: read.endedAtPrecision } }),
      }
    : null;

// Loads these books in full, in the order given.
async function findInOrder(userId: string, ids: string[]) {
  const found = await libraryModel.findUserBooksWithCatalog(userId, ids);
  const byId = new Map(found.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

// One page of a shelf, in the plain shape the page and client components share.
// A page past the end shows the last one, which happens when moving books away
// empties the page being viewed. Only the allowed page sizes are used.
export async function listShelfPage(
  userId: string,
  filters: Pick<UserBookFilters, "status" | "owned" | "formats" | "genres" | "tropes" | "year" | "search" | "sort">,
  requestedPage = 1,
  requestedSize: number = DEFAULT_SHELF_PAGE_SIZE,
) {
  const pageSize = parsePageSize(requestedSize) ?? DEFAULT_SHELF_PAGE_SIZE;
  // By read dates, length or purchase date, every matching book is ordered here and only the
  // page's books are loaded in full; otherwise the database orders and pages.
  const ordered = await orderInMemory(userId, filters, filters.sort);
  const total = ordered ? ordered.length : await libraryModel.countUserBooks(userId, toUserBookFilter(filters));
  const pageCount = Math.max(Math.ceil(total / pageSize), 1);
  const page = Math.min(Math.max(requestedPage, 1), pageCount);
  const skip = (page - 1) * pageSize;
  const rows = ordered
    ? await findInOrder(userId, ordered.slice(skip, skip + pageSize).map(({ id }) => id))
    : await listUserBooks(userId, { ...filters, take: pageSize, skip });
  const pending = await pendingEnrichmentIds(rows);
  return { books: rows.map((row) => toShelfBook(row, pending)), page, pageCount, pageSize, total, firstIndex: skip + 1 };
}

// Any book in the reader's library not enriched yet, shared or their own
// document, can be sent on request (8.2e, 8.2l).
const isWaitingForEnrichment = ({ book }: LibraryCatalogRow) => book.aiEnrichedAt === null;

// Books already sent in a batch the cron hasn't collected, which can't be sent
// again meanwhile. Only looked up when a book waiting for enrichment is shown.
async function pendingEnrichmentIds(rows: LibraryCatalogRow[]) {
  return new Set(rows.some(isWaitingForEnrichment) ? await findPendingBookIds() : []);
}

// A library book in the plain shape the shelf and the book's page share: the
// reader's own details over the catalog's.
function toShelfBook(row: LibraryCatalogRow, pendingIds: Set<string>): ShelfBook {
  const { id, status, formats, pageCount, audioMinutes, authors, coverUrl, readThroughs, book } = row;
  // The latest read is the most recent by date, not the most recently entered.
  const [latest, ...earlier] = sortReads(readThroughs);
  return {
    id,
    status,
    hearted: row.hearted,
    formats,
    pageCount: pageCount ?? book.pageCount,
    audioMinutes,
    readDates: latestReadValues(latest),
    latestRead: toShelfRead(latest),
    earlierReads: earlier.length,
    pastReads: earlier
      .filter((read) => read.outcome === ReadOutcome.FINISHED)
      .map((read) => ({ id: read.id, values: latestReadValues(read) })),
    acquiredValues: toDateValues("acquired", row.acquiredAt, row.acquiredAtPrecision),
    title: book.title,
    subtitle: book.subtitle ?? undefined,
    isbn13: book.isbn13 ?? undefined,
    authors: authors.length ? authors : book.authors,
    coverUrl: coverUrl ?? book.coverUrl,
    ...shownTopics(readerTopics(row), catalogTopics(book)),
    canEnrich: isWaitingForEnrichment(row) && !pendingIds.has(book.id),
  };
}

// Everything about one book in the reader's library, for its page (9.0):
// what the shelf card has, plus the synopsis, every read (rereads included,
// newest first by when it happened) and where it came from. Another reader's book, or an unknown
// id, is not found.
export async function getBookDetails(userId: string, userBookId: string): Promise<BookDetails> {
  const row = await libraryModel.findUserBookWithCatalog(userId, userBookId);
  if (!row) throw new NotFoundError("Book not found");
  const { book } = row;
  return {
    ...toShelfBook(row, await pendingEnrichmentIds([row])),
    description: book.description ?? undefined,
    publishedYear: book.publishedYear ?? undefined,
    publisher: book.publisher ?? undefined,
    lengthCategory: book.lengthCategory ?? undefined,
    source: row.source,
    addedAt: row.addedAt,
    acquired: row.acquiredAt ? { date: row.acquiredAt, precision: row.acquiredAtPrecision } : undefined,
    reads: sortReadsByTime(row.readThroughs).map((read) => ({ id: read.id, outcome: read.outcome, ...toShelfRead(read) })),
  };
}

// Throws InvalidTransitionError for a change that isn't allowed. Records no
// date unless `at` is given: the moment of the move isn't when a book was
// finished, so it's never saved as if it were. Giving up is different: the
// day a book goes to DNF is the day it was given up, so `today` (the reader's
// calendar day) is recorded as the DNF read's end.
export function updateStatus(
  userId: string,
  userBookId: string,
  status: ReadingStatus,
  at: Date | null = null,
  today?: Date,
  outerTx?: Tx,
) {
  return inTransaction(outerTx, async (tx) => {
    const current = await findToChange(userId, userBookId, tx);
    const change = readChangeFor(current, status);
    if (current.status === status) return current;
    const when = at ?? (status === ReadingStatus.DNF ? (today ?? null) : null);
    await applyReadChanges(userId, [{ userBookId, change }], when, tx);
    return saveState(userId, current, { status, formats: current.formats }, tx);
  });
}

// Marks a wishlist book as one the reader wants most, or not (8.3c).
export async function heartUserBook(userId: string, userBookId: string, hearted: boolean) {
  const changed = await libraryModel.updateHearted(userId, userBookId, hearted);
  if (!changed) throw new NotFoundError("That book isn't on your Wishlist.");
}

// Moves many books at once. Books that can't move are reported, not fatal.
// Records no dates: a bulk move doesn't know when each book was read.
export async function updateStatuses(
  userId: string,
  userBookIds: string[],
  status: ReadingStatus,
) {
  const ids = [...new Set(userBookIds)];
  if (ids.length > MAX_BULK_BOOKS) {
    throw new ValidationError(`You can move up to ${MAX_BULK_BOOKS} books at once.`);
  }

  return transaction(async (tx) => {
    await libraryModel.lockUserBooks(userId, ids, tx);
    const books = await libraryModel.findUserBooks(userId, ids, tx);
    const byId = new Map(books.map((book) => [book.id, book]));
    const changes: { userBookId: string; change: ReadChange }[] = [];
    const tbrChanges: BookChange[] = [];
    const skipped: SkippedBook[] = [];
    for (const userBookId of ids) {
      const book = byId.get(userBookId);
      if (!book) skipped.push({ userBookId, reason: NOT_IN_LIBRARY });
      else if (book.status === status) skipped.push({ userBookId, reason: "Already on that list" });
      else if (!canTransition(book, status)) skipped.push({ userBookId, reason: "Can't move to that list" });
      else {
        changes.push({ userBookId, change: readChangeFor(book, status) });
        tbrChanges.push({ userBookId, before: book, after: { status, formats: book.formats } });
      }
    }
    const moved = changes.map(({ userBookId }) => userBookId);
    if (moved.length) {
      await applyReadChanges(userId, changes, null, tx);
      await libraryModel.updateUserBookStatuses(userId, moved, status, tx);
      await recordTbrChanges(userId, tbrChanges, tx);
    }
    return { moved, skipped };
  });
}

export function updateFormats(userId: string, userBookId: string, formats: BookFormat[]) {
  return transaction(async (tx) => {
    const current = await findToChange(userId, userBookId, tx);
    return saveState(userId, current, changeFormats(current, formats), tx);
  });
}

// The latest read by date, as the shelf shows it: the open read first, then the
// most recent dates.
async function findLatestRead(userId: string, userBookId: string, tx: Tx) {
  return sortReads(await readModel.findBookReads(userId, userBookId, tx)).at(0);
}

// Saves the dates the form showed for the latest read. After a status change
// they go to the read that change acted on: the one it closed, or the one it
// added. Without a change, to the latest read by date, which is the
// one the form showed.
async function saveLatestReadDates(
  userId: string,
  userBookId: string,
  status: ReadingStatus,
  dates: ReadDates,
  tx: Tx,
  actedOn?: string,
) {
  if (status !== ReadingStatus.READING && status !== ReadingStatus.FINISHED) return;
  let readId = actedOn;
  if (actedOn === CREATED) readId = (await readModel.findNewestRead(userId, userBookId, tx))?.id;
  if (!actedOn) readId = (await findLatestRead(userId, userBookId, tx))?.id;
  const fields = toEditedReadFields(dates, status === ReadingStatus.FINISHED);
  if (readId) await readModel.updateBookReadDates(userId, userBookId, readId, fields, tx);
}

const READ_NOT_FOUND = "That read isn't in your library.";

// Never changes the book's status or formats, never touches the open read,
// and never removes a read. An id must be one of this book's finished reads.
async function savePastReads(userId: string, userBookId: string, pastReads: PastRead[], tx: Tx) {
  const edited = pastReads.filter((read): read is Required<PastRead> => Boolean(read.id));
  if (edited.length) {
    const finished = new Set(
      (await readModel.findBookReads(userId, userBookId, tx))
        .filter((read) => read.outcome === ReadOutcome.FINISHED)
        .map((read) => read.id),
    );
    for (const { id, dates } of edited) {
      if (!finished.has(id)) throw new NotFoundError(READ_NOT_FOUND);
      await readModel.updateBookReadDates(userId, userBookId, id, toEditedReadFields(dates, true), tx);
    }
  }
  const added = pastReads.filter(({ id }) => !id);
  if (added.length) {
    await readModel.createReads(
      added.map(({ dates }) => ({ userBookId, outcome: ReadOutcome.FINISHED, ...toReadFields(dates) })),
      tx,
    );
  }
}


// Moves one book with the dates the reader chose. Dates left blank stay unknown.
export function moveUserBook(userId: string, userBookId: string, status: ReadingStatus, dates: ReadDates) {
  return transaction(async (tx) => {
    const current = await findToChange(userId, userBookId, tx);
    const change = readChangeFor(current, status);
    const actedOn = await applyReadChanges(userId, [{ userBookId, change }], null, tx);
    const updated = await saveState(userId, current, { status, formats: current.formats }, tx);
    await saveLatestReadDates(userId, userBookId, status, dates, tx, actedOn.get(userBookId));
    return updated;
  });
}

const sameList = (a: string[], b: string[]) => a.join(";") === b.join(";");

// Saves what belongs to this reader. `dates` apply to the latest read, and
// `pastReads` to earlier ones; no read is ever removed. Throws
// InvalidTransitionError for a status change that isn't allowed.
export function editUserBook(userId: string, userBookId: string, edit: BookEdit) {
  return transaction(async (tx) => {
    await libraryModel.lockUserBook(userId, { id: userBookId }, tx);
    const current = await libraryModel.findUserBookWithCatalog(userId, userBookId, tx);
    if (!current) throw new NotFoundError(NOT_IN_LIBRARY);

    const owned = changeFormats(current, edit.formats);
    const status = edit.status ?? notStartedStatusFor(owned.formats);
    const change = readChangeFor(owned, status);
    const actedOn = await applyReadChanges(userId, [{ userBookId, change }], null, tx);
    // Only real differences are kept, so later catalog fixes still reach this book.
    const updated = await libraryModel.updateEditedUserBook(
      userId,
      userBookId,
      {
        status,
        formats: owned.formats,
        ...readerDetails(edit, current.book),
        audioMinutes: edit.audioMinutes ?? null,
        ...acquiredFields(edit.acquired),
        ...(edit.topics ? await readerTopicFields(edit.topics, current.book, tx) : {}),
      },
      tx,
    );

    await recordTbrChanges(userId, [{ userBookId, before: current, after: { status, formats: owned.formats } }], tx);
    await saveLatestReadDates(userId, userBookId, status, edit.dates, tx, actedOn.get(userBookId));
    if (status === ReadingStatus.FINISHED && edit.pastReads?.length) {
      await savePastReads(userId, userBookId, edit.pastReads, tx);
    }
    return updated;
  });
}

// Takes the book out of this user's library, with its read history. The shared
// catalog book stays, for other readers and for adding it again later.
export function removeUserBook(userId: string, userBookId: string) {
  return transaction(async (tx) => {
    const current = await findToChange(userId, userBookId, tx);
    await libraryModel.deleteUserBook(userId, userBookId, tx);
    await recordTbrChanges(userId, [{ userBookId, before: current, after: null }], tx);
  });
}

// The same as removeUserBook for many books. Returns how many were removed, which
// leaves out any that aren't in this user's library.
export function removeUserBooks(userId: string, userBookIds: string[]) {
  const ids = [...new Set(userBookIds)];
  if (ids.length > MAX_BULK_BOOKS) {
    throw new ValidationError(`You can delete up to ${MAX_BULK_BOOKS} books at once.`);
  }
  return transaction(async (tx) => {
    await libraryModel.lockUserBooks(userId, ids, tx);
    const books = await libraryModel.findUserBooks(userId, ids, tx);
    const removed = await libraryModel.deleteUserBooks(userId, ids, tx);
    await recordTbrChanges(userId, books.map((book) => ({ userBookId: book.id, before: book, after: null })), tx);
    return removed;
  });
}

// The genres and tropes in use across the reader's whole library, for the
// shelf filter. The same on every shelf.
export async function listLibraryTopics(userId: string) {
  return topicsInUse(await libraryModel.listLibraryTopics(userId));
}

// The years the Finished shelf can be filtered by, newest first.
export async function listFinishedYears(userId: string) {
  return finishedYears(await libraryModel.listFinishedDates(userId));
}

// Changes the dates of this book's reads, from the "Edit reads" dialog on its
// page. Each read must be this reader's read of this book. A date left blank
// clears it; the current read (no outcome) has no end date to set, and
// can't be deleted. An edit with no id is an earlier finished read the reader
// added, as the edit dialog's + adds one.
export function editReadDates(userId: string, userBookId: string, edits: ReadEdit[]) {
  return transaction(async (tx) => {
    const book = await libraryModel.findUserBook(userId, userBookId, tx);
    if (!book) throw new NotFoundError(NOT_IN_LIBRARY);
    const reads = new Map((await readModel.findBookReads(userId, userBookId, tx)).map((read) => [read.id, read]));
    const added = edits.filter((edit) => !edit.id);
    if (added.length) {
      await readModel.createReads(
        added.map(({ dates }) => ({ userBookId, outcome: ReadOutcome.FINISHED, ...toReadFields(dates) })),
        tx,
      );
    }
    const toDelete: string[] = [];
    for (const { id, dates, remove } of edits) {
      if (!id) continue;
      const read = reads.get(id);
      if (!read) throw new NotFoundError("That read isn't on this book any more. Reload the page.");
      if (remove) {
        // Keeps the book's list true: the current read ends by moving the book.
        if (read.outcome === null) throw new ValidationError("The current read can't be deleted. Move the book instead.");
        toDelete.push(id);
        continue;
      }
      await readModel.updateReadDates(userId, id, toEditedReadFields(dates, read.outcome !== null), tx);
    }
    if (toDelete.length) await readModel.deleteBookReads(userId, userBookId, toDelete, tx);
    return book;
  });
}
