// The book types: the shared catalog, a shelf, a lookup, a search and the
// book form. Plain data only.
import type { BookFormat, LengthCategory, ReadingStatus, ReadOutcome, UserBookSource } from "@/generated/prisma/enums";
import type { PartialDate } from "./dates.type";
import type { MetadataSourceName } from "./metadata.type";

// Shelves

// A shelf book's latest read, with only the dates that are known.
export type ShelfRead = { started?: PartialDate; ended?: PartialDate };

// Authors, cover and pages are this reader's if they set them, or else the catalog's.
export type ShelfBook = {
  id: string;
  title: string;
  // The catalog's, shown (not edited) in the edit dialog.
  subtitle?: string;
  isbn13?: string;
  authors: string[];
  coverUrl: string | null;
  status: ReadingStatus;
  // Wanted most, on the Wishlist only (8.3c).
  hearted: boolean;
  formats: BookFormat[];
  pageCount: number | null;
  // An audiobook's length in minutes, or null.
  audioMinutes: number | null;
  // The latest read's dates, as the edit form's text.
  readDates: Record<string, string>;
  // The latest read's dates, for the card to show at their precision.
  latestRead: ShelfRead | null;
  // How many reads there are besides the latest one.
  earlierReads: number;
  // The earlier finished reads, most recent first, as the edit form's text.
  pastReads: { id: string; values: Record<string, string> }[];
  // When the reader got the book, as the edit form's text.
  acquiredValues: Record<string, string>;
  // One genre and one trope (the reader's, else the oldest), and the tags.
  genre: string | null;
  trope: string | null;
  tags: string[];
  // A private document not enriched yet, which its owner may send to the AI
  // (8.2e).
  canEnrich?: boolean;
};

// One read on a book's page: the dates that are known, and how it ended (null
// while it's the current read).
export type BookDetailsRead = ShelfRead & { id: string; outcome: ReadOutcome | null };

// Everything a book's page shows: the shelf card's book plus the catalog's
// synopsis and year, every read (latest first) and where it came from.
export type BookDetails = ShelfBook & {
  description?: string;
  publishedYear?: number;
  publisher?: string;
  lengthCategory?: LengthCategory;
  source: UserBookSource;
  addedAt: Date;
  acquired?: PartialDate;
  // The main one first; always at least one.
  editions: BookEditionDetails[];
  // The reader edited its cover, authors, publisher or pages.
  hasOwnDetails: boolean;
  reads: BookDetailsRead[];
};

// Looking a book up

// A provider's record, for a search result added without an ISBN.
export type ProviderRef = { source: MetadataSourceName; sourceId: string };

// The reader's copy of a book: its list, formats and stored acquired date
// (empty when none), which the form shows instead of today (8.2h).
export type LibraryCopy = { status: ReadingStatus; formats: BookFormat[]; acquiredValues: Record<string, string> };

// One of the reader's own documents that a found book can replace (8.3b).
// `id` is its library entry, and `copy` is what the reader has once replaced.
export type ReplaceableDocument = { id: string; title: string; authors: string[]; copy: LibraryCopy };

// What a provider or the catalog says of a book, before the reader's own details.
export type FoundDetails = {
  title: string;
  subtitle?: string;
  authors: string[];
  coverUrl?: string;
  pageCount?: number;
  publishedYear?: number;
  publisher?: string;
  language?: string;
};

// What tells two editions of a book apart (F8).
export type EditionDetails = { isbn13?: string | null; publisher?: string | null; language?: string | null };

// One edition of a book in the library, for its page (F8).
export type BookEditionDetails = FoundDetails & {
  bookId: string;
  // The one shown everywhere, with the reader's own details.
  main: boolean;
  isbn13?: string;
  formats: BookFormat[];
};

// One side of a replacement, as text; empty when unknown.
export type EditionSide = Record<
  "title" | "subtitle" | "authors" | "coverUrl" | "pageCount" | "publishedYear" | "publisher" | "language" | "isbn13",
  string
>;

// What a found edition is, and what replacing the book with it would change (F8).
export type EditionPreview = {
  now: EditionSide;
  next: EditionSide;
  // `next` with the reader's own cover, authors, publisher and pages kept.
  nextWithEdits: EditionSide;
  hasEdits: boolean;
  // What the reader has after it.
  status: ReadingStatus;
  formats: BookFormat[];
  reads: number;
  // Set when the edition is already in the library: the two become one. `repeated` reads
  // ended on the same day in both.
  merges?: { status: ReadingStatus; repeated: number };
  // It's one of this book's other editions already, so it can't be added.
  alreadyEdition: boolean;
};

export type IsbnPreview = {
  // Missing for a search result with no ISBN, which is added by `ref` instead.
  isbn13?: string;
  ref?: ProviderRef;
  title: string;
  subtitle?: string;
  authors: string[];
  coverUrl?: string;
  pageCount?: number;
  publishedYear?: number;
  publisher?: string;
  // Where the details shown come from.
  from: "CATALOG" | "OPEN_LIBRARY" | "GOOGLE_BOOKS";
  // Set when the book is already in the reader's library, or replaces a
  // document that is.
  inLibrary?: LibraryCopy;
  // The document adding this book replaces.
  replaces?: ReplaceableDocument;
  // Documents that may be this book, for the reader to decide.
  closeDocuments?: ReplaceableDocument[];
};

export type IsbnPreviewResult = { found: true; preview: IsbnPreview } | { found: false; isbn13: string };

export type SearchResult = ProviderRef & {
  title: string;
  subtitle?: string;
  authors: string[];
  coverUrl?: string;
  publishedYear?: number;
  isbn13?: string;
  // The list it's on, when the reader already has it.
  inLibrary?: ReadingStatus;
  // What they have is a document of theirs, which adding this book replaces.
  isDocument?: boolean;
};

// The book form

// The book a form starts from: a book found by the add form's ISBN lookup or
// title search,
// or a shelf book in the edit dialog. A shelf book fits as it is.
export type BookFormBook = {
  title: string;
  subtitle?: string;
  authors: string[];
  coverUrl?: string | null;
  pageCount?: number | null;
  isbn13?: string;
  publisher?: string;
  formats?: string[];
  status?: ReadingStatus;
  audioMinutes?: number | null;
  readDates?: Record<string, string>;
  pastReads?: { id: string; values: Record<string, string> }[];
  acquiredValues?: Record<string, string>;
  // The reader's genre, trope and tags as shown (theirs, else the catalog's).
  genre?: string | null;
  trope?: string | null;
  tags?: string[];
};

// What a submit reports back. `ok` false keeps the form as it is, with what
// was typed; an error is shown here, a success message too.
export type BookFormResult = { ok: boolean; error?: string; message?: string };

export type BookIdentity = {
  asin?: string | null;
  isbn13?: string | null;
  isbn10?: string | null;
  title: string;
  authors: string[];
};

export type ManualBookDetails = {
  title: string;
  authors: string[];
  subtitle?: string;
  coverUrl?: string;
  pageCount?: number;
  isbn?: string;
};

export type AmazonBookDetails = {
  asin?: string;
  title: string;
  authors: string[];
  coverUrl?: string;
};

export type AmazonDocDetails = {
  title: string;
  authors: string[];
  coverUrl?: string;
};

export type CatalogBookIds = { id: string; ownerId: string | null; isbn13: string | null; isbn10: string | null };

export type DescribedBook = CatalogBookIds & {
  description: string | null;
  descriptionCheckedAt: Date | null;
  openLibraryId: string | null;
  googleBooksId: string | null;
};

export type EnrichableBook = DescribedBook & { aiEnrichedAt: Date | null };

// What a book's publisher can be known by, besides the reader's own.
export type CatalogPublisher = { publisher: string | null; guessedPublisher: string | null; authors: string[] };

// A finished book to find the publisher of.
export type UnpublishedBook = { id: string; title: string; authors: string[]; dedupeKey: string; isbn13: string | null; language: string | null };

export type CatalogDetails = {
  ownerId: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  coverUrl: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  publisher: string | null;
  language: string | null;
  openLibraryId: string | null;
  googleBooksId: string | null;
};

// What can be filled: never null, since a fill only ever adds a value.
export type CatalogBlanks = {
  subtitle?: string;
  authors?: string[];
  dedupeKey?: string;
  authorSearch?: string;
  coverUrl?: string;
  pageCount?: number;
  publishedYear?: number;
  publisher?: string;
  language?: string;
  openLibraryId?: string;
  googleBooksId?: string;
};

// Barcode scanning

// What a scanned photo gave: a book's ISBN-13, or the message to show.
export type BookBarcodeResult = { isbn13: string; error?: undefined } | { isbn13?: undefined; error: string };

// What one live-scan video frame showed.
export type LiveFrame = { kind: "book"; isbn13: string } | { kind: "product" } | { kind: "none" };

// A book in a list to choose from (BookSearch).
export type ListedBook = Pick<ShelfBook, "id" | "title" | "authors" | "coverUrl">;
