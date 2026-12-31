import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookFormat, ReadingStatus, UserBookSource } from "@/generated/prisma/enums";

// A fake Prisma client that records every call.
type Args = {
  where?: { userId?: string; userId_bookId?: { userId?: string }; userBook?: { userId?: string } };
  data?: { userId?: string }[];
};
const calls: { method: string; args: Args }[] = [];
const results: Record<string, unknown[]> = {};

const recorder = () =>
  new Proxy(
    {},
    {
      get: (_target, method: string) =>
        vi.fn(async (args: Args) => {
          calls.push({ method, args });
          return results[method]?.shift() ?? null;
        }),
    },
  );

vi.mock("@/server/db", () => ({ prisma: { userBook: recorder(), readThrough: recorder(), bookEdition: recorder(), replacedBook: recorder(), readingSession: recorder() } }));

const model = await import("@/server/library/library.model");
const reads = await import("@/server/library/read-through.model");
const editions = await import("@/server/library/book-edition.model");
const replaced = await import("@/server/library/replaced-book.model");

const USER = "user-1";
const state = { status: ReadingStatus.TO_READ, formats: [BookFormat.PHYSICAL] };
const newBook = { userId: USER, bookId: "book-1", source: UserBookSource.MANUAL, ...state };

beforeEach(() => {
  calls.length = 0;
  for (const key of Object.keys(results)) delete results[key];
  results.createManyAndReturn = [[{ id: "new" }]];
});

describe("lockUserBook", () => {
  it.each([{ id: "ub" }, { bookId: "b" }])("holds only this user's book: %o", async (which) => {
    const raw = vi.fn();
    await model.lockUserBook(USER, which as { id: string }, { $queryRaw: raw } as never);
    const [sql, ...values] = raw.mock.calls[0];
    expect(sql.join("?")).toContain('"userId" = ? FOR UPDATE');
    expect(new Set(values)).toEqual(new Set([Object.values(which)[0], USER]));
    expect(values.at(-1)).toBe(USER);
  });
});

it("lockUserBooks holds only this user's books, always in the same order", async () => {
  const raw = vi.fn();
  await model.lockUserBooks(USER, ["b", "a"], { $queryRaw: raw } as never);
  const [sql, ...values] = raw.mock.calls[0];
  expect(sql.join("?")).toContain('"userId" = ? ORDER BY "id" FOR UPDATE');
  expect(values).toEqual([["b", "a"], USER]);
});

describe("every model function is scoped by userId", () => {
  it.each([
    ["findUserBookByBookId", () => model.findUserBookByBookId(USER, "b")],
    ["findUserBook", () => model.findUserBook(USER, "ub")],
    ["findEntryToReplace", () => model.findEntryToReplace(USER, "ub")],
    ["clearOwnDetails", () => model.clearOwnDetails(USER, "ub")],
    ["updateMergedUserBook", () => model.updateMergedUserBook(USER, "ub", { ...state, hearted: true } as never)],
    ["findUserBooks", () => model.findUserBooks(USER, ["ub"])],
    ["findUserBookWithCatalog", () => model.findUserBookWithCatalog(USER, "ub")],
    ["findOwnDocuments", () => model.findOwnDocuments(USER, ["dune", "dunes"])],
    ["findOwnDocument", () => model.findOwnDocument(USER, "ub")],
    ["changeUserBookBook", () => model.changeUserBookBook(USER, "ub", "book-2")],
    ["createUserBook", () => model.createUserBook(newBook)],
    ["listUserBooks", () => model.listUserBooks(USER, { take: 10, formats: [BookFormat.EBOOK] })],
    ["countUserBooks", () => model.countUserBooks(USER, { formats: [BookFormat.EBOOK] })],
    ["listUserBookReadDates", () => model.listUserBookReadDates(USER, { formats: [BookFormat.EBOOK] })],
    ["listUserBookLengths", () => model.listUserBookLengths(USER, { formats: [BookFormat.EBOOK] })],
    ["listUserBookAcquiredDates", () => model.listUserBookAcquiredDates(USER, { formats: [BookFormat.EBOOK] })],
    ["findUserBooksWithCatalog", () => model.findUserBooksWithCatalog(USER, ["ub"])],
    ["listFinishedDates", () => model.listFinishedDates(USER)],
    ["listLibraryTopics", () => model.listLibraryTopics(USER)],
    ["updateUserBookState", () => model.updateUserBookState(USER, "ub", state)],
    ["updateTracking", () => model.updateTracking(USER, "ub", { trackBy: "PAGE", pageCount: 320 })],
    ["updateUserBookStatuses", () => model.updateUserBookStatuses(USER, ["ub"], ReadingStatus.FINISHED)],
    ["findChangeableReads", () => reads.findChangeableReads(USER, ["ub"])],
    ["closeReads", () => reads.closeReads(USER, ["r"], "DNF", null)],
    ["deleteOpenReads", () => reads.deleteOpenReads(USER, ["ub"])],
  ])("%s", async (_name, run) => {
    await run();
    expect(calls).toHaveLength(1);
    const { where, data } = calls[0].args;
    const scoped = where?.userId ?? where?.userId_bookId?.userId ?? where?.userBook?.userId ?? data?.[0]?.userId;
    expect(scoped).toBe(USER);
  });
});

describe("hearts (8.3c)", () => {
  const data = () => calls.map(({ args }) => args.data);

  it("only changes a book on this reader's Wishlist, and says whether there was one", async () => {
    results.updateMany = [{ count: 1 }, { count: 0 }];
    await expect(model.updateHearted(USER, "ub", true)).resolves.toBe(true);
    await expect(model.updateHearted(USER, "ub", false)).resolves.toBe(false);
    expect(calls[0].args).toEqual({ where: { id: "ub", userId: USER, status: "WISHLIST" }, data: { hearted: true } });
  });

  const edited = {
    formats: [],
    pageCount: null,
    authors: [],
    authorSearch: "",
    coverUrl: null,
    publisher: null,
    audioMinutes: null,
    acquiredAt: null,
    acquiredAtPrecision: "DAY" as const,
  };
  const writes = (status: ReadingStatus) => [
    () => model.updateUserBookState(USER, "ub", { status, formats: [] }),
    () => model.updateEditedUserBook(USER, "ub", { ...edited, status }),
    () => model.updateUserBookStatuses(USER, ["ub"], status),
  ];

  it("clears the heart whichever way a book leaves the Wishlist", async () => {
    for (const write of writes(ReadingStatus.TO_READ)) await write();
    expect(data()).toEqual(Array(3).fill(expect.objectContaining({ status: "TO_READ", hearted: false })));
  });

  it("keeps it while the book stays there", async () => {
    for (const write of writes(ReadingStatus.WISHLIST)) await write();
    for (const written of data()) expect(written).not.toHaveProperty("hearted");
  });
});

describe("the reader's own documents", () => {
  it("only finds private books of theirs", async () => {
    await model.findOwnDocuments(USER, ["dune", "dunes"]);
    await model.findOwnDocument(USER, "ub");
    expect(calls.map(({ args }) => args.where)).toEqual([
      { userId: USER, book: { ownerId: USER, OR: [{ dedupeKey: { contains: "dune" } }, { dedupeKey: { contains: "dunes" } }] } },
      { id: "ub", userId: USER, book: { ownerId: USER } },
    ]);
  });
});

describe("createUserBook", () => {
  it("returns the new row", async () => {
    await expect(model.createUserBook(newBook)).resolves.toEqual({ id: "new" });
  });

  it("returns null when the user already has the book", async () => {
    results.createManyAndReturn = [[]];
    await expect(model.createUserBook(newBook)).resolves.toBeNull();
  });

  it("uses ON CONFLICT, which can't abort a surrounding transaction", async () => {
    await model.createUserBook(newBook);
    expect(calls[0].args).toMatchObject({ skipDuplicates: true });
  });
});

describe("owned books", () => {
  it("lists books with any format and no status filter", async () => {
    await model.listUserBooks(USER, { take: 10, owned: true });
    expect(calls[0].args.where).toMatchObject({ userId: USER, status: undefined, formats: { isEmpty: false } });
  });

  it("counts with the same filter", async () => {
    await model.countUserBooks(USER, { owned: true });
    expect(calls[0].args.where).toMatchObject({ userId: USER, status: undefined, formats: { isEmpty: false } });
  });

  it("narrows to the ticked formats, which already means owned", async () => {
    await model.listUserBooks(USER, { take: 10, owned: true, formats: [BookFormat.AUDIO] });
    expect(calls[0].args.where).toMatchObject({ formats: { hasSome: ["AUDIO"] } });
  });
});

describe("listUserBooks", () => {
  it("matches books owned in any of the formats", async () => {
    await model.listUserBooks(USER, { take: 10, formats: [BookFormat.EBOOK, BookFormat.AUDIO] });
    expect(calls[0].args.where).toMatchObject({ formats: { hasSome: ["EBOOK", "AUDIO"] } });
  });

  it.each([
    [{ by: "added", direction: "asc" }, [{ hearted: "desc" }, { addedAt: "asc" }, { id: "asc" }]],
    [{ by: "title", direction: "asc" }, [{ hearted: "desc" }, { book: { title: "asc" } }, { id: "asc" }]],
    [{ by: "title", direction: "desc" }, [{ hearted: "desc" }, { book: { title: "desc" } }, { id: "asc" }]],
    [undefined, [{ hearted: "desc" }, { addedAt: "desc" }, { id: "asc" }]],
  ] as const)("orders by %j", async (sort, orderBy) => {
    await model.listUserBooks(USER, { take: 10, sort });
    expect((calls[0].args as unknown as { orderBy: unknown }).orderBy).toEqual(orderBy);
  });
});

const searchFor = (text: string, normalized = text.toLowerCase(), tag = text.toLowerCase()) => ({
  text,
  normalized,
  author: text.toLowerCase(),
  surname: text.toLowerCase().split(" ").at(-1) ?? "",
  tag,
});
const insensitive = (text: string) => ({ contains: text, mode: "insensitive" });
type Where = { OR: unknown[]; AND: unknown[] };

describe("listUserBooks search", () => {
  it("finds the title, the normalized key and any author's name or surname", async () => {
    await model.listUserBooks(USER, { take: 10, search: searchFor("Rebecca Yarros") });
    const authors = [{ authorSearch: { contains: "rebecca yarros" } }, { authorSearch: { contains: " yarros|" } }];
    const where = calls[0].args.where as unknown as Where;
    // The reader's own authors, then the catalog's.
    expect(where.OR.slice(0, 3)).toEqual([
      ...authors,
      { book: { OR: [{ title: insensitive("Rebecca Yarros") }, { dedupeKey: { contains: "rebecca yarros" } }, ...authors] } },
    ]);
  });

  it("doesn't match every book when the text normalizes to nothing", async () => {
    await model.listUserBooks(USER, { take: 10, search: { text: "!!", normalized: "", author: "", surname: "", tag: "!!" } });
    const where = calls[0].args.where as unknown as Where;
    expect(where.OR[0]).toEqual({ book: { OR: [{ title: insensitive("!!") }] } });
  });

  it("finds part of a tag: the reader's once they've edited them, else the catalog's", async () => {
    await model.listUserBooks(USER, { take: 10, search: searchFor("School") });
    const where = calls[0].args.where as unknown as Where;
    expect(where.OR).toEqual(
      expect.arrayContaining([
        { tagsEdited: true, tagSearch: { contains: "school" } },
        { tagsEdited: false, book: { tagSearch: { contains: "school" } } },
      ]),
    );
  });

  it("finds part of a genre or trope name, the reader's or the catalog's", async () => {
    await model.listUserBooks(USER, { take: 10, search: searchFor("lovers") });
    const where = calls[0].args.where as unknown as Where;
    expect(where.OR).toEqual(
      expect.arrayContaining([
        { genreEdited: true, genre: { name: insensitive("lovers") } },
        { genreEdited: false, book: { genres: { some: { genre: { name: insensitive("lovers") } } } } },
        { tropeEdited: true, trope: { name: insensitive("lovers") } },
        { tropeEdited: false, book: { tropes: { some: { trope: { name: insensitive("lovers") } } } } },
      ]),
    );
  });
});

describe("listUserBooks genres and tropes", () => {
  it("matches any genre ticked and any trope ticked, the reader's or the catalog's", async () => {
    await model.listUserBooks(USER, { take: 10, genres: ["Romance", "Fantasy"], tropes: ["Enemies to Lovers"] });
    expect(calls[0].args.where).toMatchObject({
      userId: USER,
      AND: [
        {
          OR: [
            { genreEdited: true, genre: { name: { in: ["Romance", "Fantasy"] } } },
            { genreEdited: false, book: { genres: { some: { genre: { name: { in: ["Romance", "Fantasy"] } } } } } },
          ],
        },
        {
          OR: [
            { tropeEdited: true, trope: { name: { in: ["Enemies to Lovers"] } } },
            { tropeEdited: false, book: { tropes: { some: { trope: { name: { in: ["Enemies to Lovers"] } } } } } },
          ],
        },
      ],
    });
  });

  it("adds no condition without them", async () => {
    await model.listUserBooks(USER, { take: 10 });
    expect(calls[0].args.where).toMatchObject({ AND: [] });
  });
});

describe("listUserBooks by year finished", () => {
  it("matches a finished read that ended in the year", async () => {
    await model.listUserBooks(USER, { take: 10, finishedIn: 2025 });
    const endedAt = { gte: new Date("2025-01-01"), lt: new Date("2026-01-01") };
    expect(calls[0].args.where).toMatchObject({ userId: USER, AND: [{ readThroughs: { some: { outcome: "FINISHED", endedAt } } }] });
  });

  it("matches the books with no finish date", async () => {
    await model.countUserBooks(USER, { finishedIn: "none" });
    expect(calls[0].args.where).toMatchObject({
      userId: USER,
      AND: [{ readThroughs: { none: { outcome: "FINISHED", endedAt: { not: null } } } }],
    });
  });
});

describe("listUserBooks by length and language", () => {
  it("matches the reader's pages, then the catalog's, then the AI's guess", async () => {
    await model.listUserBooks(USER, { take: 10, lengths: ["SHORT"] });
    const pages = { gte: 150, lte: 249 };
    expect(calls[0].args.where).toMatchObject({
      userId: USER,
      AND: [
        {
          OR: [
            { pageCount: pages },
            { pageCount: null, book: { pageCount: pages } },
            { pageCount: null, book: { pageCount: null, lengthCategory: "SHORT" } },
          ],
        },
      ],
    });
  });

  it("leaves the guesses out, and matches several lengths and no pages", async () => {
    await model.countUserBooks(USER, { lengths: ["LONG", "none"], onlyPages: true });
    const pages = { gte: 501, lte: undefined };
    expect(calls[0].args.where).toMatchObject({
      userId: USER,
      AND: [{ OR: [{ pageCount: pages }, { pageCount: null, book: { pageCount: pages } }, { pageCount: null, book: { pageCount: null } }] }],
    });
  });

  it("matches any edition's language, the reader's over the catalog's", async () => {
    await model.listUserBooks(USER, { take: 10, languages: ["pt"] });
    const known = { in: ["pt"] };
    expect(calls[0].args.where).toMatchObject({
      userId: USER,
      AND: [
        {
          OR: [
            { editions: { none: {} }, book: { language: known } },
            { editions: { some: { OR: [{ language: known }, { language: null, book: { language: known } }] } } },
          ],
        },
      ],
    });
  });

  it("matches books with no language in any edition", async () => {
    await model.listUserBooks(USER, { take: 10, languages: ["none"] });
    const where = calls[0].args.where as { AND: { OR: unknown[] }[] };
    expect(where.AND[0].OR.slice(2)).toEqual([
      { editions: { none: {} }, book: { language: null } },
      { editions: { some: {}, every: { language: null, book: { language: null } } } },
    ]);
  });

  it("lists only this reader's languages", async () => {
    await model.listLanguages(USER);
    expect(calls[0].args.where).toEqual({ userId: USER });
  });
});

describe("removing and editing a book", () => {
  it("only deletes the user's own row", async () => {
    results.deleteMany = [{ count: 1 }];
    await expect(model.deleteUserBook(USER, "ub")).resolves.toBe(1);
    expect(calls[0].args.where).toEqual({ id: "ub", userId: USER });
  });

  it("only deletes the user's own rows in bulk", async () => {
    results.deleteMany = [{ count: 2 }];
    await expect(model.deleteUserBooks(USER, ["a", "b"])).resolves.toBe(2);
    expect(calls[0].args.where).toEqual({ id: { in: ["a", "b"] }, userId: USER });
  });

  it("scopes an edit by user", async () => {
    await model.updateEditedUserBook(USER, "ub", {
      status: "TO_READ",
      formats: [],
      pageCount: 310,
      audioMinutes: 750,
      acquiredAt: null,
      acquiredAtPrecision: "DAY",
      authors: [],
      authorSearch: "",
      coverUrl: null,
      publisher: null,
    });
    expect(calls[0].args.where).toEqual({ id: "ub", userId: USER });
  });

  it("scopes read dates by user", async () => {
    await reads.findNewestRead(USER, "ub");
    await reads.findBookReads(USER, "ub");
    await reads.updateReadDates(USER, "r", { startedAt: null });
    results.updateMany = [{ count: 1 }];
    await expect(reads.updateBookReadDates(USER, "ub", "r", { startedAt: null })).resolves.toBe(1);
    for (const call of calls) expect(call.args.where).toMatchObject({ userBook: { userId: USER } });
    expect(calls[3].args.where).toMatchObject({ id: "r", userBookId: "ub" });
  });
});

describe("read history safety", () => {
  it("only ever deletes open reads", async () => {
    await reads.deleteOpenReads(USER, ["ub"]);
    expect(calls[0].args.where).toMatchObject({ outcome: null });
  });

  it("never loads finished or DNF reads to change them", async () => {
    await reads.findChangeableReads(USER, ["ub"]);
    expect(calls[0].args.where).toMatchObject({ outcome: null });
  });
});

describe("editions and replaced books", () => {
  it("only reads and changes this user's", async () => {
    await editions.findEditions(USER, "ub");
    await editions.findEditionsWithBooks(USER, "ub");
    await editions.setEditions(USER, "ub", []);
    await replaced.moveReplacedBooks(USER, "a", "b");
    await replaced.findReplacedBook(USER, { bookId: null, dedupeKey: "k" });
    expect(calls).toHaveLength(5);
    for (const { args } of calls) expect(args.where?.userId).toBe(USER);
    calls.length = 0;
    await reads.moveReads(USER, "a", "b");
    await reads.joinReads(USER, "r1", "r2");
    expect(calls).toHaveLength(4);
    for (const { args } of calls) expect(args.where?.userBook?.userId).toBe(USER);
  });

  it("saves the editions in order, as the user's own", async () => {
    await editions.setEditions(USER, "ub", [
      { bookId: "b1", formats: ["EBOOK"], language: null },
      { bookId: "b2", formats: [], language: "pt" },
    ]);
    expect(calls.map(({ method }) => method)).toEqual(["deleteMany", "createMany"]);
    expect(calls[1].args.data).toEqual([
      { userId: USER, userBookId: "ub", bookId: "b1", formats: ["EBOOK"], language: null, position: 0 },
      { userId: USER, userBookId: "ub", bookId: "b2", formats: [], language: "pt", position: 1 },
    ]);
  });

  it("records a replaced book as the user's", async () => {
    await replaced.createReplacedBook(USER, { userBookId: "ub", bookId: null, dedupeKey: "k" });
    expect(calls[0].args.data).toEqual({ userId: USER, userBookId: "ub", bookId: null, dedupeKey: "k" });
  });

  it("finds a book on the shelf by another edition's title", async () => {
    await model.listUserBooks(USER, { take: 10, search: { text: "Reino", normalized: "reino" } as never });
    const where = calls[0].args.where as unknown as { userId: string; OR: unknown[] };
    expect(where.userId).toBe(USER);
    expect(JSON.stringify(where.OR)).toContain('"editions":{"some":{"book"');
  });
});

describe("the rest of the queries", () => {
  it("matches search results against this user's books only", async () => {
    await model.findUserBooksMatching(USER, { isbn13s: ["978"], dedupeKeys: ["k"] });
    const book = { OR: [{ isbn13: { in: ["978"] } }, { dedupeKey: { in: ["k"] } }] };
    expect(calls[0].args.where).toEqual({ userId: USER, OR: [{ book }, { editions: { some: { book } } }] });
  });

  it("changes only the acquired date of the user's own book", async () => {
    const acquired = { acquiredAt: new Date("2026-01-01"), acquiredAtPrecision: "MONTH" as const };
    await model.updateAcquired(USER, "ub", acquired);
    expect(calls[0]).toEqual({ method: "update", args: { where: { id: "ub", userId: USER }, data: acquired } });
  });

  it("filters by the given statuses", async () => {
    await model.countUserBooks(USER, { status: [ReadingStatus.READING, ReadingStatus.DNF] });
    expect(calls[0].args.where).toMatchObject({ status: { in: ["READING", "DNF"] } });
  });

  it("pages from a cursor, skipping the cursor's own row", async () => {
    await model.listUserBooks(USER, { take: 10, cursor: "ub-9" });
    expect(calls[0].args).toMatchObject({ cursor: { id: "ub-9" }, skip: 1, take: 10 });
  });

  it("pages by offset without a cursor", async () => {
    await model.listUserBooks(USER, { take: 10, skip: 20 });
    expect(calls[0].args).toMatchObject({ skip: 20 });
    expect(calls[0].args).not.toHaveProperty("cursor");
  });

  it("leaves out tag matches when the search has no tag text", async () => {
    await model.listUserBooks(USER, { take: 10, search: { text: "x", normalized: "x", author: "", surname: "", tag: "" } });
    expect(JSON.stringify(calls[0].args.where)).not.toContain("tagSearch");
  });

  it("uses the transaction passed in", async () => {
    const findMany = vi.fn(async () => []);
    await model.findUserBooksMatching(USER, { isbn13s: [], dedupeKeys: [] }, { userBook: { findMany } } as never);
    expect(findMany).toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });
});

it("listReadBooks reads only this user's owned books that were read", async () => {
  await model.listReadBooks(USER);
  expect(calls).toEqual([
    { method: "findMany", args: expect.objectContaining({ where: { userId: USER, formats: { isEmpty: false }, readThroughs: { some: {} } } }) },
  ]);
});

it("listLibraryCovers reads only this user's books", async () => {
  await model.listLibraryCovers(USER);
  expect(calls).toEqual([{ method: "findMany", args: expect.objectContaining({ where: { userId: USER } }) }]);
});
