import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { type DatePrecision, type ProgressMeasure, ReadingStatus, ReadOutcome, type UserBookSource } from "@/generated/prisma/enums";
import { LENGTH_PAGES } from "@/server/books/length.rules";
import { prisma } from "@/server/db";
import type { MergedEntry, ReadingState, UserBookFilter, UserBookQuery } from "@/types/library.type";
import type { Db, Tx } from "@/types/server.type";
import type { BookLength, FinishedYear } from "@/types/shelf.type";

// Every function takes the user's id and filters by it, so one user can never
// read or change another user's books.

const withCatalog = {
  genre: { select: { name: true } },
  trope: { select: { name: true } },
  book: {
    include: {
      genres: { include: { genre: true } },
      tropes: { include: { trope: true } },
    },
  },
  readThroughs: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.UserBookInclude;

// Whether it's the entry's main edition or another (F8): a book is only ever in one entry.
export function findUserBookByBookId(userId: string, bookId: string, db: Db = prisma) {
  return db.userBook.findFirst({ where: { userId, OR: [{ bookId }, { editions: { some: { bookId } } }] } });
}

// This user's books matching any of these ISBNs or dedupe keys, for marking
// search results already in their library.
export function findUserBooksMatching(
  userId: string,
  { isbn13s, dedupeKeys }: { isbn13s: string[]; dedupeKeys: string[] },
  db: Db = prisma,
) {
  const book = { OR: [{ isbn13: { in: isbn13s } }, { dedupeKey: { in: dedupeKeys } }] };
  const known = { select: { isbn13: true, dedupeKey: true, ownerId: true } };
  return db.userBook.findMany({
    where: { userId, OR: [{ book }, { editions: { some: { book } } }] },
    select: { status: true, book: known, editions: { select: { book: known } } },
  });
}

const documentFields = {
  id: true,
  bookId: true,
  status: true,
  formats: true,
  authors: true,
  coverUrl: true,
  pageCount: true,
  publisher: true,
  acquiredAt: true,
  acquiredAtPrecision: true,
  book: { select: { title: true, authors: true, dedupeKey: true } },
  readThroughs: { select: { outcome: true, startedAt: true, startedAtPrecision: true, endedAt: true, endedAtPrecision: true } },
} satisfies Prisma.UserBookSelect;

// This reader's own documents (private books) whose title holds one
// of these normalized ones, oldest first. Whether they're the same book is decided by
// matchDocuments.
export function findOwnDocuments(userId: string, normalizedTitles: string[], db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, book: { ownerId: userId, OR: normalizedTitles.map((title) => ({ dedupeKey: { contains: title } })) } },
    select: documentFields,
    orderBy: [{ addedAt: "asc" }, { id: "asc" }],
  });
}

export function findOwnDocument(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.findFirst({
    where: { id: userBookId, userId, book: { ownerId: userId } },
    select: documentFields,
  });
}

// Points a library entry at another book, keeping everything else about it.
export function changeUserBookBook(userId: string, userBookId: string, bookId: string, db: Db = prisma) {
  return db.userBook.update({ where: { id: userBookId, userId }, data: { bookId } });
}

// The entry and what replacing its book needs to know (F8).
export function findEntryToReplace(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.findFirst({
    where: { id: userBookId, userId },
    include: {
      book: true,
      readThroughs: { select: { outcome: true, startedAt: true, startedAtPrecision: true, endedAt: true, endedAtPrecision: true } },
    },
  });
}

// Takes the reader's own cover, authors, publisher and pages off, so the catalog's show.
export function clearOwnDetails(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.update({
    where: { id: userBookId, userId },
    data: { authors: [], authorSearch: "", pageCount: null, coverUrl: null, publisher: null },
  });
}

export function updateMergedUserBook(userId: string, userBookId: string, data: MergedEntry, db: Db = prisma) {
  return db.userBook.update({ where: { id: userBookId, userId }, data: { ...data, ...heartFor(data.status) } });
}

export function findUserBook(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.findFirst({ where: { id: userBookId, userId } });
}

// Holds a book until the transaction ends, so of two changes at once (a double
// tap) the second sees what the first did. Read the book after it, not before.
export function lockUserBook(userId: string, { id, bookId }: { id: string; bookId?: never } | { id?: never; bookId: string }, tx: Tx) {
  return id
    ? tx.$queryRaw`SELECT 1 FROM "UserBook" WHERE "id" = ${id} AND "userId" = ${userId} FOR UPDATE`
    : tx.$queryRaw`SELECT 1 FROM "UserBook" WHERE ("bookId" = ${bookId} OR "id" IN (SELECT "userBookId" FROM "BookEdition" WHERE "bookId" = ${bookId})) AND "userId" = ${userId} FOR UPDATE`;
}

// The same for many. Always in the same order, so two moves of the same books
// can't each wait for the other.
export function lockUserBooks(userId: string, userBookIds: string[], tx: Tx) {
  return tx.$queryRaw`SELECT 1 FROM "UserBook" WHERE "id" = ANY(${userBookIds}) AND "userId" = ${userId} ORDER BY "id" FOR UPDATE`;
}

export function findUserBooks(userId: string, userBookIds: string[], db: Db = prisma) {
  return db.userBook.findMany({ where: { id: { in: userBookIds }, userId } });
}

export function findUserBookWithCatalog(userId: string, userBookId: string, db: Db = prisma) {
  return db.userBook.findFirst({ where: { id: userBookId, userId }, include: withCatalog });
}

// Returns null when the user already has this book. Uses ON CONFLICT rather
// than catching a unique-key error, which would abort a surrounding transaction.
export async function createUserBook(
  data: {
    userId: string;
    bookId: string;
    source: UserBookSource;
    audioMinutes?: number | null;
    acquiredAt?: Date | null;
    acquiredAtPrecision?: DatePrecision;
    // The reader's own details, when they differ from the catalog's.
    authors?: string[];
    authorSearch?: string;
    pageCount?: number | null;
    coverUrl?: string | null;
    publisher?: string | null;
  } & ReadingState,
  db: Db = prisma,
) {
  const created = await db.userBook.createManyAndReturn({
    data: [data],
    skipDuplicates: true,
  });
  return created.at(0) ?? null;
}

function formatsWhere({ formats, owned }: UserBookFilter) {
  if (formats) return { hasSome: formats };
  return owned ? { isEmpty: false } : undefined;
}

const insensitive = (text: string) => ({ contains: text, mode: "insensitive" as const });

// A reader's own genre, trope and tags replace the catalog's once edited, so
// each is matched on the reader's row when edited and on the catalog's if not.
const topicMatches = (search: NonNullable<UserBookFilter["search"]>): Prisma.UserBookWhereInput[] => [
  ...(search.tag
    ? [
        { tagsEdited: true, tagSearch: { contains: search.tag } },
        { tagsEdited: false, book: { tagSearch: { contains: search.tag } } },
      ]
    : []),
  { genreEdited: true, genre: { name: insensitive(search.text) } },
  { genreEdited: false, book: { genres: { some: { genre: { name: insensitive(search.text) } } } } },
  { tropeEdited: true, trope: { name: insensitive(search.text) } },
  { tropeEdited: false, book: { tropes: { some: { trope: { name: insensitive(search.text) } } } } },
];

const genreFilter = (names: string[]): Prisma.UserBookWhereInput => ({
  OR: [
    { genreEdited: true, genre: { name: { in: names } } },
    { genreEdited: false, book: { genres: { some: { genre: { name: { in: names } } } } } },
  ],
});

const tropeFilter = (names: string[]): Prisma.UserBookWhereInput => ({
  OR: [
    { tropeEdited: true, trope: { name: { in: names } } },
    { tropeEdited: false, book: { tropes: { some: { trope: { name: { in: names } } } } } },
  ],
});

// A book finished in two years is in both.
const finishedInFilter = (year: FinishedYear): Prisma.UserBookWhereInput => {
  const outcome = ReadOutcome.FINISHED;
  if (year === "none") return { readThroughs: { none: { outcome, endedAt: { not: null } } } };
  const endedAt = { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) };
  return { readThroughs: { some: { outcome, endedAt } } };
};

const noPages = { pageCount: null, book: { pageCount: null } } satisfies Prisma.UserBookWhereInput;

// The reader's own page count over the catalog's; with neither, the AI's guess.
const lengthFilter = (lengths: BookLength[], onlyPages = false): Prisma.UserBookWhereInput => ({
  OR: lengths.flatMap((length): Prisma.UserBookWhereInput[] => {
    if (length === "none") return [noPages];
    const pages = { gte: LENGTH_PAGES[length].min, lte: LENGTH_PAGES[length].max };
    return [
      { pageCount: pages },
      { pageCount: null, book: { pageCount: pages } },
      ...(onlyPages ? [] : [{ pageCount: null, book: { pageCount: null, lengthCategory: length } }]),
    ];
  }),
});

// A book has rows for its editions only once it has several or a language of the reader's,
// which is over the catalog's (see BookEdition).
const languageFilter = (languages: string[]): Prisma.UserBookWhereInput => {
  const known = { in: languages.filter((language) => language !== "none") };
  return {
    OR: [
      { editions: { none: {} }, book: { language: known } },
      { editions: { some: { OR: [{ language: known }, { language: null, book: { language: known } }] } } },
      ...(languages.includes("none")
        ? [
            { editions: { none: {} }, book: { language: null } },
            { editions: { some: {}, every: { language: null, book: { language: null } } } },
          ]
        : []),
    ],
  };
};

const userBookWhere = (userId: string, query: UserBookFilter) => {
  const { search } = query;
  const authorMatches = search
    ? [
        ...(search.author ? [{ authorSearch: { contains: search.author } }] : []),
        ...(search.surname ? [{ authorSearch: { contains: ` ${search.surname}|` } }] : []),
      ]
    : [];
  return {
    userId,
    status: query.status ? { in: query.status } : undefined,
    formats: formatsWhere(query),
    source: query.source,
    OR: search
      ? [
          ...authorMatches,
          {
            book: {
              OR: [
                { title: insensitive(search.text) },
                // Text that normalizes to nothing ("!!") would otherwise match every book.
                ...(search.normalized ? [{ dedupeKey: { contains: search.normalized } }] : []),
                ...authorMatches,
              ],
            },
          },
          // A translation is found by its own title (F8).
          {
            editions: {
              some: {
                book: {
                  OR: [
                    { title: insensitive(search.text) },
                    ...(search.normalized ? [{ dedupeKey: { contains: search.normalized } }] : []),
                  ],
                },
              },
            },
          },
          ...topicMatches(search),
        ]
      : undefined,
    AND: [
      ...(query.genres ? [genreFilter(query.genres)] : []),
      ...(query.tropes ? [tropeFilter(query.tropes)] : []),
      ...(query.finishedIn ? [finishedInFilter(query.finishedIn)] : []),
      ...(query.lengths ? [lengthFilter(query.lengths, query.onlyPages)] : []),
      ...(query.languages ? [languageFilter(query.languages)] : []),
    ],
  } satisfies Prisma.UserBookWhereInput;
};

// Hearted books first, which only the Wishlist has (8.3c).
// The id keeps pages stable when dates tie. Purchase dates are ordered in the
// service, since a book without one sorts by its added date (8.2i).
const userBookOrder = (
  sort: UserBookQuery["sort"] = { by: "added", direction: "desc" },
): Prisma.UserBookOrderByWithRelationInput[] => {
  // The title is the catalog's; a reader can't change it.
  if (sort.by === "title") return [{ hearted: "desc" }, { book: { title: sort.direction } }, { id: "asc" }];
  return [{ hearted: "desc" }, { addedAt: sort.direction }, { id: "asc" }];
};

export function listUserBooks(userId: string, query: UserBookQuery, db: Db = prisma) {
  return db.userBook.findMany({
    where: userBookWhere(userId, query),
    include: withCatalog,
    orderBy: userBookOrder(query.sort),
    take: query.take,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : { skip: query.skip }),
  });
}

// Every matching book with only what ordering by read dates needs, for the
// orders the database can't do itself (by a date on the book's reads).
export function listUserBookReadDates(userId: string, query: UserBookFilter, db: Db = prisma) {
  return db.userBook.findMany({
    where: userBookWhere(userId, query),
    select: {
      id: true,
      addedAt: true,
      readThroughs: { select: { outcome: true, startedAt: true, endedAt: true, createdAt: true } },
    },
  });
}

// The books on Finished with when each was finished, for the shelf's filter by year.
export function listFinishedDates(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, status: ReadingStatus.FINISHED },
    select: { readThroughs: { where: { outcome: ReadOutcome.FINISHED }, select: { endedAt: true } } },
  });
}

// Every matching book with only its page counts, for ordering by length: the
// reader's count over the catalog's, which the database can't order by.
export function listUserBookLengths(userId: string, query: UserBookFilter, db: Db = prisma) {
  return db.userBook.findMany({
    where: userBookWhere(userId, query),
    select: { id: true, hearted: true, addedAt: true, pageCount: true, book: { select: { pageCount: true } } },
  });
}

// Every matching book with only what ordering by purchase date needs.
export function listUserBookAcquiredDates(userId: string, query: UserBookFilter, db: Db = prisma) {
  return db.userBook.findMany({
    where: userBookWhere(userId, query),
    select: { id: true, hearted: true, addedAt: true, acquiredAt: true },
  });
}

// These books with their catalog details, in no particular order.
// The whole library as covers, whatever each book's list, to choose from.
export function listLibraryCovers(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId },
    select: { id: true, authors: true, coverUrl: true, book: { select: { title: true, authors: true, coverUrl: true } } },
    orderBy: [{ book: { title: "asc" } }, { id: "asc" }],
  });
}

// The owned books with a read, and their dates, for the TBR tracker's past (11c3).
export function listReadBooks(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId, formats: { isEmpty: false }, readThroughs: { some: {} } },
    select: {
      id: true,
      formats: true,
      acquiredAt: true,
      acquiredAtPrecision: true,
      addedAt: true,
      readThroughs: { select: { startedAt: true, startedAtPrecision: true, endedAt: true, endedAtPrecision: true } },
    },
  });
}

export function findUserBooksWithCatalog(userId: string, userBookIds: string[], db: Db = prisma) {
  return db.userBook.findMany({ where: { id: { in: userBookIds }, userId }, include: withCatalog });
}

export function countUserBooks(userId: string, query: UserBookFilter, db: Db = prisma) {
  return db.userBook.count({ where: userBookWhere(userId, query) });
}

// When the reader got the book. Only this column changes, so the shelf order
// (addedAt), status and reads stay as they are.
// Every library book's genre and trope, edited and catalog, for the shelf
// filter's "only genres in my books".
export function listLanguages(userId: string, db: Db = prisma) {
  const book = { select: { language: true } };
  return db.userBook.findMany({ where: { userId }, select: { book, editions: { select: { language: true, book } } } });
}

export function listLibraryTopics(userId: string, db: Db = prisma) {
  return db.userBook.findMany({
    where: { userId },
    select: {
      genreEdited: true,
      genre: { select: { name: true } },
      tropeEdited: true,
      trope: { select: { name: true } },
      book: {
        select: {
          genres: { select: { genre: { select: { name: true } } } },
          tropes: { select: { trope: { select: { name: true } } } },
        },
      },
    },
  });
}

export function updateAcquired(
  userId: string,
  userBookId: string,
  acquired: { acquiredAt: Date | null; acquiredAtPrecision: DatePrecision },
  db: Db = prisma,
) {
  return db.userBook.update({ where: { id: userBookId, userId }, data: acquired });
}

// A book off the Wishlist has no heart (8.3c). Every function that writes a
// status spreads this, so no way of leaving the list can forget it.
const heartFor = (status: ReadingStatus) => (status === ReadingStatus.WISHLIST ? {} : { hearted: false });

// Only a book on this user's Wishlist. Returns whether there was one.
export async function updateHearted(userId: string, userBookId: string, hearted: boolean, db: Db = prisma) {
  const { count } = await db.userBook.updateMany({
    where: { id: userBookId, userId, status: ReadingStatus.WISHLIST },
    data: { hearted },
  });
  return count === 1;
}

// How the reader tracks this book, and a length they typed or corrected while
// tracking it, on their copy.
export function updateTracking(
  userId: string,
  userBookId: string,
  tracking: { trackBy: ProgressMeasure; pageCount?: number; audioMinutes?: number },
  db: Db = prisma,
) {
  return db.userBook.updateMany({ where: { id: userBookId, userId }, data: tracking });
}

export function updateUserBookState(
  userId: string,
  userBookId: string,
  { status, formats }: ReadingState,
  db: Db = prisma,
) {
  return db.userBook.update({
    where: { id: userBookId, userId },
    data: { status, formats, ...heartFor(status) },
  });
}

export function updateEditedUserBook(
  userId: string,
  userBookId: string,
  data: ReadingState & {
    pageCount: number | null;
    authors: string[];
    authorSearch: string;
    coverUrl: string | null;
    publisher: string | null;
    audioMinutes: number | null;
    acquiredAt: Date | null;
    acquiredAtPrecision: DatePrecision;
  } & Partial<{
    genreId: string | null;
    genreEdited: boolean;
    tropeId: string | null;
    tropeEdited: boolean;
    tags: string[];
    tagsEdited: boolean;
    tagSearch: string;
  }>,
  db: Db = prisma,
) {
  return db.userBook.update({
    where: { id: userBookId, userId },
    data: { ...data, ...heartFor(data.status) },
  });
}

// Removes the book from this user's library, and its reads by cascade. The
// catalog book stays. Returns how many rows went, which is 0 for someone else's.
export async function deleteUserBook(userId: string, userBookId: string, db: Db = prisma) {
  const { count } = await db.userBook.deleteMany({ where: { id: userBookId, userId } });
  return count;
}

export async function deleteUserBooks(userId: string, userBookIds: string[], db: Db = prisma) {
  const { count } = await db.userBook.deleteMany({ where: { id: { in: userBookIds }, userId } });
  return count;
}

export function updateUserBookStatuses(
  userId: string,
  userBookIds: string[],
  status: ReadingStatus,
  db: Db = prisma,
) {
  return db.userBook.updateMany({
    where: { id: { in: userBookIds }, userId },
    data: { status, ...heartFor(status) },
  });
}
