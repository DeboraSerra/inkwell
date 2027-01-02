import type { PartialDate, ReadDates } from "./dates.type";
import type { BookLength, FinishedYear, ShelfSort } from "./shelf.type";
import type { BookFormat, DatePrecision, ReadOutcome, ReadingStatus, TagSource, UserBookSource } from "@/generated/prisma/enums";
import type { BookEdition, UserBook } from "@/generated/prisma/client";
import type { choiceFields } from "@/server/library/isbn-book.schema";
import type { readDateFields } from "@/server/library/manual-book.schema";
import type { findEditionsWithBooks } from "@/server/library/book-edition.model";
import type * as libraryModel from "@/server/library/library.model";
import type * as libraryService from "@/server/library/library.service";
import type { lookupIsbn } from "@/server/metadata/metadata.service";
import type { EnrichableBook, IsbnPreview, ProviderRef, EditionPreview } from "./books.type";
import type { BookMetadata } from "./metadata.type";
import type { z } from "zod";

export type NewRead = {
  userBookId: string;
  startedAt?: Date | null;
  startedAtPrecision?: DatePrecision;
  endedAt?: Date | null;
  endedAtPrecision?: DatePrecision;
  outcome?: ReadOutcome | null;
};

export type ReadDateText = { [K in keyof typeof readDateFields]?: string };

export type PastReadInput = { id?: string; dates: ReadDates };

export type ManualBookValues = {
  title?: string;
  authors?: string;
  subtitle?: string;
  coverUrl?: string;
  pageCount?: string;
  publisher?: string;
  isbn?: string;
  formats?: string[];
  status?: string;
  startedDay?: string;
  startedMonth?: string;
  startedYear?: string;
  endedDay?: string;
  endedMonth?: string;
  endedYear?: string;
  audioHours?: string;
  audioMinutes?: string;
  acquiredDay?: string;
  acquiredMonth?: string;
  acquiredYear?: string;
  pastReads?: Record<string, string>;
};

export type ChoiceInput = z.infer<z.ZodObject<typeof choiceFields>>;

export type AddManualBookState = {
  message?: string;
  error?: string;
  // What was typed, so a rejected form keeps it.
  values?: ManualBookValues;
};

export type IsbnLookupResult = {
  preview?: IsbnPreview;
  // The cleaned ISBN-13, so the manual form can start from it.
  notFound?: { isbn13: string };
  error?: string;
};

export type AddIsbnBookState = AddManualBookState;

export type SearchPreviewResult = { preview?: IsbnPreview; error?: string };

// How the reader found the edition to replace a book with (F8).
export type EditionChoice = ProviderRef | { isbn: string };

// What to do with a found edition: put it in place of the main one, or keep it beside it.
export type EditionChange =
  | { mode: "REPLACE"; keepEdits: boolean }
  | { mode: "ADD"; formats: BookFormat[]; main: boolean; keepEdits: boolean };

export type EditionPreviewResult = { preview?: EditionPreview; error?: string };

export type SaveEditionResult = { userBookId?: string; error?: string };

export type EditionResult = { error?: string };

// One edition of a library entry, as it's stored.
export type EntryEdition = Pick<BookEdition, "bookId" | "formats" | "language">;

export type BookEditionRow = Awaited<ReturnType<typeof findEditionsWithBooks>>[number];

export type BookChangeResult = {
  error?: string;
  // `finishedReadId` is the read this change finished, if it did.
  book?: { id: string; status: ReadingStatus; formats: BookFormat[]; finishedReadId?: string };
};

export type LoadShelfResult = {
  error?: string;
  shelf?: Awaited<ReturnType<typeof libraryService.listShelfPage>>;
};

export type OrderedRead = {
  outcome: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  createdAt: Date;
};

// What ordering by purchase date needs (8.2i): the acquired date, else the
// added date.
export type AcquiredOrdered = { id: string; addedAt: Date; acquiredAt: Date | null };

// What ordering by length needs: the reader's page count over the catalog's.
export type LengthOrdered = {
  id: string;
  addedAt: Date;
  pageCount: number | null;
  book: { pageCount: number | null };
};

export type UserBookFilter = {
  status?: ReadingStatus[];
  // Owned in any of these formats.
  formats?: BookFormat[];
  // Owned in at least one format. Ticked formats already imply it.
  owned?: boolean;
  source?: UserBookSource;
  // Raw text matched against the title and its normalized form against the
  // dedupe key. `author` is matched against any author's name, and `surname`
  // against any author's last word, so "JRR Tolkien" finds "J. R. R. Tolkien".
  // Authors are searched in the catalog and in the reader's own list.
  // `tag` is the text lower-cased, matched against part of any one tag.
  search?: { text: string; normalized: string; author: string; surname: string; tag: string };
  genres?: string[];
  tropes?: string[];
  // Finished in this year, or with no finish date.
  finishedIn?: FinishedYear;
  // Any of these lengths, by pages, or by the AI's guess for a book with none unless
  // `onlyPages`. "none" is a book with no page count.
  lengths?: BookLength[];
  onlyPages?: boolean;
  // Any edition in one of these languages. "none" is a book with no known language.
  languages?: string[];
};

// A book's languages, by edition, as the shelf's filter lists them.
export type LanguageRow = {
  book: { language: string | null };
  editions: readonly { language: string | null; book: { language: string | null } }[];
};

// A book's finished reads, as the shelf's filter by year needs them.
export type FinishedDates = { readThroughs: readonly { endedAt: Date | null }[] };

export type UserBookQuery = UserBookFilter & {
  // By date added (the default, newest first), purchase date or title.
  sort?: { by: "added" | "title"; direction: "asc" | "desc" };
  take: number;
  cursor?: string;
  skip?: number;
};

export type ReadingState = {
  status: ReadingStatus;
  formats: BookFormat[];
};

// What a status change does to the book's reads.
export type ReadChange =
  | "none"
  | "open"
  | "closeFinished"
  | "closeDnf"
  | "addFinished"
  | "addDnf"
  | "discardOpen";

// The read a status change acted on: an existing one by id, or "created" for
// the read it added, which is then the book's newest entry.
export type ActedOn = Map<string, string>;

export type AddBookInput = {
  bookId: string;
  // Empty means the book isn't owned, so it goes on the Wishlist.
  formats: BookFormat[];
  source: UserBookSource;
  status?: ReadingStatus;
  // When the status was reached, for books read or started in the past. Null
  // when that isn't known; left out, it means now.
  at?: Date | null;
  // Dates the user gave for the first read, which win over `at`.
  dates?: ReadDates;
  // An audiobook's length in minutes, when the reader gave one.
  audioMinutes?: number;
  // More finished reads, for a book added as already read more than once.
  pastReads?: PastRead[];
  // When the reader got the book, if known.
  acquired?: PartialDate;
  // The reader's own authors, pages and cover, already reduced to what
  // differs from the catalog (readerDetails).
  details?: ReaderDetails;
};

export type ReaderDetails = OwnDetails;

// What matching a document to a found book looks at (8.3b).
export type MatchedDocument = { book: { title: string; dedupeKey: string } };

// The reader's documents that are a found book: a sure one, or the ones to ask
// about.
export type DocumentMatches<T> = { perfect?: T; close: T[] };

export type ShownDetails = { authors: string[]; pageCount: number | null; coverUrl: string | null; publisher: string | null };

// One of the reader's own documents, as the library holds it.
export type OwnDocument = Awaited<ReturnType<typeof libraryModel.findOwnDocuments>>[number];

export type FoundLookup = Exclude<Awaited<ReturnType<typeof lookupIsbn>>, { found: "none" }>;

export type LookupChoices = {
  formats: BookFormat[];
  status?: ReadingStatus;
  dates?: ReadDates;
  audioMinutes?: number;
  pastReads?: PastRead[];
  acquired?: PartialDate;
  source?: typeof UserBookSource.ISBN | typeof UserBookSource.SEARCH;
  // The library entry of the reader's own document this book replaces (8.3b).
  documentId?: string;
  // The reader's own details, from the add form; kept only where they differ
  // from what the preview showed.
  authors?: string[];
  pageCount?: number;
  coverUrl?: string;
  publisher?: string;
};

export type UserBookFilters = {
  status?: ReadingStatus | ReadingStatus[];
  // Owned in any of these formats.
  formats?: BookFormat[];
  // Owned in at least one format, whatever the list (the Owned shelf).
  owned?: boolean;
  source?: UserBookSource;
  // Matches the title, any author's first or last name (ignoring case and
  // accents), or part of a tag, genre or trope.
  search?: string;
  // The book has any of these genres, and any of these tropes, by name.
  genres?: string[];
  tropes?: string[];
  // Finished in this year, or with no finish date.
  year?: FinishedYear;
  lengths?: BookLength[];
  onlyPages?: boolean;
  languages?: string[];
  sort?: ShelfSort;
  take?: number;
  // The id of the last row of the previous page.
  cursor?: string;
  skip?: number;
};

export type StoredRead = {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
};

export type SkippedBook = { userBookId: string; reason: string };

// Another finished read in the book's history, besides the latest one: new
// when it has no id, or an earlier read's corrected dates when it has one.
export type PastRead = { id?: string; dates: ReadDates };

export type BookEdit = {
  formats: BookFormat[];
  // Left out means not started: formats decide between Wishlist and TBR.
  status?: ReadingStatus;
  // Left out, or the same as the catalog, means the catalog's value is used.
  pageCount?: number;
  authors?: string[];
  coverUrl?: string;
  publisher?: string;
  // Left out means no length, which clears a stored one.
  audioMinutes?: number;
  dates: ReadDates;
  // Earlier finished reads: corrected dates, and reads added with the dialog.
  pastReads?: PastRead[];
  // When the reader got the book. Left out clears it, as with read dates.
  acquired?: PartialDate;
  // The reader's genre, trope and tags. Left out, they don't change.
  topics?: TopicChoice;
};

// What an add's message says. `replaced` when it took a document's place.
export type AddedBook = {
  book: { title: string };
  userBook: { status: ReadingStatus };
  created: boolean;
  replaced?: boolean;
};

// A reader's library entry, without its catalog book.
export type UserBookEntry = NonNullable<Awaited<ReturnType<typeof libraryModel.findUserBookByBookId>>>;

// A library entry with its book and reads, for replacing the book (F8).
export type EntryToReplace = NonNullable<Awaited<ReturnType<typeof libraryModel.findEntryToReplace>>>;

export type MergedRead = EntryToReplace["readThroughs"][number];

export type OwnDetails = Pick<UserBook, "authors" | "authorSearch" | "pageCount" | "coverUrl" | "publisher">;

// What the entry that stays holds once another is merged into it.
export type MergedEntry = ReadingState &
  OwnDetails &
  Pick<
    UserBook,
    | "acquiredAt"
    | "acquiredAtPrecision"
    | "audioMinutes"
    | "trackBy"
    | "hearted"
    | "genreId"
    | "genreEdited"
    | "tropeId"
    | "tropeEdited"
    | "tags"
    | "tagsEdited"
    | "tagSearch"
  >;

// The two books of a merge by hand (F19): the one whose page it's on, and the one chosen.
export type MergeSide = "this" | "other";

// What a book shows that only one of the two can give the merged one.
export type MergeDetails = {
  coverUrl: string | null;
  authors: string[];
  pageCount: number | null;
  audioMinutes: number | null;
  genre: string | null;
  trope: string | null;
  tags: string[];
};

export type MergeDetail = keyof MergeDetails;

export type MergeBook = MergeDetails & {
  title: string;
  subtitle: string | null;
  language?: string;
  publisher?: string;
  publishedYear?: number;
  isbn13?: string;
};

// Whose title and edition is the main one, and whose each detail is.
export type MergeChoices = { main: MergeSide; details: Record<MergeDetail, MergeSide> };

export type MergePreview = {
  books: Record<MergeSide, MergeBook>;
  // The details both have and don't agree on, which the reader chooses.
  asked: MergeDetail[];
  // What the merged book is.
  status: ReadingStatus;
  formats: BookFormat[];
  reads: number;
  // Both have a read still going, which become one.
  joinsReads: boolean;
  // Reads that ended on the same day in both.
  repeated: number;
};

export type MergePreviewResult = { preview?: MergePreview; error?: string };

export type MergingEntry = MergedEntry & { readThroughs: readonly MergedRead[] };

// A book just added, with the provider record it was found with, if any.
export type JustAddedBook = { book: EnrichableBook; metadata?: BookMetadata };

// A genre or trope attached to a book, by name, for the card's label.
export type TaggedName = { name: string; source: TagSource; createdAt: Date };

// The catalog's genres and tropes (all attached rows) and tags.
export type CatalogTopics = { genres: TaggedName[]; tropes: TaggedName[]; tags: string[] | null };

// A reader's own genre, trope and tags, by name, with whether they edited each.
export type ReaderTopics = {
  genre: string | null;
  genreEdited: boolean;
  trope: string | null;
  tropeEdited: boolean;
  tags: string[];
  tagsEdited: boolean;
};

// What the edit form sent: a genre and trope by name (null for none), and tags.
export type TopicChoice = { genre: string | null; trope: string | null; tags: string[] };

// A catalog book's genre and trope rows and tags, as the library loads them.
export type TopicRows = {
  genres: { source: TagSource; createdAt: Date; genre: { name: string } }[];
  tropes: { source: TagSource; createdAt: Date; trope: { name: string } }[];
  tags: string[] | null;
};

// One library book's genre and trope as the shelf filter sees them: the
// reader's own once edited, else every one the catalog has (Phase 7d).
export type LibraryTopicRow = {
  genreEdited: boolean;
  genre: { name: string } | null;
  tropeEdited: boolean;
  trope: { name: string } | null;
  book: { genres: { genre: { name: string } }[]; tropes: { trope: { name: string } }[] };
};

// One read from the book page's "Edit read dates" dialog: its new dates, or
// `remove` to delete it. No id is a read the reader added there.
export type ReadEdit = { id?: string; dates: ReadDates; remove?: boolean };

// One library entry with its catalog book, as the shelf and the book's page
// read it.
export type LibraryCatalogRow = NonNullable<Awaited<ReturnType<typeof libraryModel.findUserBookWithCatalog>>>;

// A finished read and when it ended, to tell rereads apart.
export type DatedRead = { id: string; endedAt: Date | null };

// The dates of a read, as stored.
export type StoredReadDates = {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  endedAt: Date | null;
  endedAtPrecision: DatePrecision;
};
