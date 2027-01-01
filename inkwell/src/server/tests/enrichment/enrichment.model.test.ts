import { beforeEach, describe, expect, it, vi } from "vitest";

const updateMany = vi.fn(async (_args: unknown) => ({ count: 1 }));
const genreCreateMany = vi.fn(async (_args: unknown) => ({ count: 1 }));
const tropeCreateMany = vi.fn(async (_args: unknown) => ({ count: 1 }));
const findMany = vi.fn(async (_args: unknown) => [] as unknown[]);
const batchFindMany = vi.fn(async (_args: unknown) => [] as unknown[]);
const batchUpdateMany = vi.fn(async (_args: unknown) => ({ count: 1 }));
vi.mock("@/server/db", () => ({
  prisma: {
    book: { updateMany, findMany },
    bookGenre: { createMany: genreCreateMany },
    bookTrope: { createMany: tropeCreateMany },
    enrichmentBatch: { findMany: batchFindMany, updateMany: batchUpdateMany },
  },
}));

const model = await import("@/server/enrichment/enrichment.model");
const enrichment = { genreIds: ["g1"], tropeIds: ["t1"], tags: ["desert"], lengthCategory: "LONG" as const, language: "pt" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("saveEnrichment", () => {
  it("marks a shared, unenriched book first, then adds rows without overwriting any", async () => {
    await expect(model.saveEnrichment("b1", enrichment)).resolves.toBe(true);
    expect(updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: "b1", ownerId: null, aiEnrichedAt: null },
      data: { aiEnrichedAt: expect.any(Date) },
    });
    expect(genreCreateMany).toHaveBeenCalledWith({
      data: [{ bookId: "b1", genreId: "g1", source: "AI" }],
      skipDuplicates: true,
    });
    expect(tropeCreateMany).toHaveBeenCalledWith({
      data: [{ bookId: "b1", tropeId: "t1", source: "AI" }],
      skipDuplicates: true,
    });
  });

  it("fills tags, length and language only while they're blank", async () => {
    await model.saveEnrichment("b1", enrichment);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "b1", ownerId: null, OR: [{ tags: { isEmpty: true } }, { tags: { equals: null } }] },
      data: { tags: ["desert"], tagSearch: "|desert|" },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "b1", ownerId: null, lengthCategory: null },
      data: { lengthCategory: "LONG" },
    });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: "b1", ownerId: null, language: null }, data: { language: "pt" } });
  });

  it("writes nothing to a private or already-enriched book", async () => {
    updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(model.saveEnrichment("b1", enrichment)).resolves.toBe(false);
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(genreCreateMany).not.toHaveBeenCalled();
    expect(tropeCreateMany).not.toHaveBeenCalled();
  });

  it("skips empty suggestions", async () => {
    await model.saveEnrichment("b1", { genreIds: [], tropeIds: [], tags: [], lengthCategory: null, language: null });
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(genreCreateMany).not.toHaveBeenCalled();
  });
});

describe("an owner's private document (8.2e)", () => {
  it("saves only on the book this owner owns", async () => {
    await model.saveEnrichment("b1", enrichment, "user-1");
    expect(updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: "b1", ownerId: "user-1", aiEnrichedAt: null },
      data: { aiEnrichedAt: expect.any(Date) },
    });
    for (const [args] of updateMany.mock.calls) expect(args).toMatchObject({ where: { ownerId: "user-1" } });
  });

  it("counts a failed attempt on the owner's book only", async () => {
    await model.recordFailedAttempt("b1", "user-1");
    expect(updateMany).toHaveBeenCalledWith({ where: { id: "b1", ownerId: "user-1" }, data: { aiAttempts: { increment: 1 } } });
  });

  it("finds a library entry's book by the reader's id", async () => {
    const findFirst = vi.fn(async (_args: unknown) => ({ book: { id: "b1" } }));
    await expect(model.findLibraryBookForEnrichment("user-1", "ub-1", { userBook: { findFirst } } as never)).resolves.toEqual({ id: "b1" });
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "ub-1", userId: "user-1" } }));
    findFirst.mockResolvedValueOnce(null as never);
    await expect(model.findLibraryBookForEnrichment("user-1", "ub-x", { userBook: { findFirst } } as never)).resolves.toBeNull();
  });
});

describe("recordFailedAttempt", () => {
  it("counts an attempt on a shared book only", async () => {
    await model.recordFailedAttempt("b1");
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "b1", ownerId: null },
      data: { aiAttempts: { increment: 1 } },
    });
  });
});

const backlog = { ownerId: null, aiEnrichedAt: null, aiAttempts: { lt: 3 } };
const needsSynopsis = {
  AND: [
    { OR: [{ description: null }, { description: "" }] },
    { descriptionCheckedAt: null },
    { OR: [{ isbn13: { not: null } }, { openLibraryId: { not: null } }, { googleBooksId: { not: null } }] },
  ],
};

describe("findBooksToEnrich", () => {
  it("takes only shared, unenriched books under the attempt limit, outside pending batches and past their synopsis lookup", async () => {
    await model.findBooksToEnrich(3, 1000, ["p1"]);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { AND: [backlog, { id: { notIn: ["p1"] } }, { NOT: needsSynopsis }] },
        orderBy: { createdAt: "asc" },
        take: 1000,
      }),
    );
  });

  it("narrows to the given books", async () => {
    await model.findBooksToEnrich(3, 1000, [], ["b1"]);
    const where = (findMany.mock.calls[0][0] as { where: { AND: unknown[] } }).where;
    expect(where.AND[0]).toEqual({ ...backlog, id: { in: ["b1"] } });
  });
});

describe("findBooksNeedingSynopsis", () => {
  it("takes shared backlog books with no synopsis, never checked, and an id or ISBN", async () => {
    await model.findBooksNeedingSynopsis(3, 40);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ...backlog, ...needsSynopsis }, take: 40 }),
    );
  });
});

describe("enrichment batches", () => {
  it("lists the books of submitted batches only", async () => {
    batchFindMany.mockResolvedValueOnce([{ bookIds: ["b1", "b2"] }, { bookIds: ["b3"] }]);
    await expect(model.findPendingBookIds()).resolves.toEqual(["b1", "b2", "b3"]);
    expect(batchFindMany).toHaveBeenCalledWith({ where: { status: "SUBMITTED" }, select: { bookIds: true } });
  });

  it("marks a batch collected only once", async () => {
    await model.markBatchCollected("row-1");
    expect(batchUpdateMany).toHaveBeenCalledWith({
      where: { id: "row-1", status: "SUBMITTED" },
      data: { status: "COLLECTED", endedAt: expect.any(Date) },
    });
  });
});

describe("lookups and batches with the db passed in", () => {
  it("reads one book's enrichment fields", async () => {
    const findUnique = vi.fn(async (_args: unknown) => ({ id: "b1" }));
    await expect(model.findBookForEnrichment("b1", { book: { findUnique } } as never)).resolves.toEqual({ id: "b1" });
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "b1" } }));
  });

  it("records a submitted batch", async () => {
    const create = vi.fn(async (_args: unknown) => ({ id: "eb1" }));
    await model.createEnrichmentBatch("msgbatch_1", ["b1", "b2"], null, { enrichmentBatch: { create } } as never);
    expect(create).toHaveBeenCalledWith({ data: { anthropicBatchId: "msgbatch_1", bookIds: ["b1", "b2"], ownerId: null } });
  });

  it("records a batch of one reader's documents with its owner", async () => {
    const create = vi.fn(async (_args: unknown) => ({ id: "eb1" }));
    await model.createEnrichmentBatch("msgbatch_2", ["d1"], "user-1", { enrichmentBatch: { create } } as never);
    expect(create).toHaveBeenCalledWith({ data: { anthropicBatchId: "msgbatch_2", bookIds: ["d1"], ownerId: "user-1" } });
  });

  it("finds the reader's shared and own books among the selected entries, whatever the attempts", async () => {
    const findManyBooks = vi.fn(async (_args: unknown) => []);
    await model.findLibraryBooksToEnrich("user-1", ["ub-1", "ub-2"], ["p1"], 1000, { book: { findMany: findManyBooks } } as never);
    expect(findManyBooks).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ ownerId: null }, { ownerId: "user-1" }],
          aiEnrichedAt: null,
          id: { notIn: ["p1"] },
          userBooks: { some: { userId: "user-1", id: { in: ["ub-1", "ub-2"] } } },
        },
        take: 1000,
      }),
    );
  });

  it("finds or counts all of the reader's waiting books when no entries are given", async () => {
    const findManyBooks = vi.fn(async (_args: unknown) => []);
    const count = vi.fn(async (_args: unknown) => 4);
    const db = { book: { findMany: findManyBooks, count } } as never;
    const where = {
      OR: [{ ownerId: null }, { ownerId: "user-1" }],
      aiEnrichedAt: null,
      id: { notIn: [] },
      userBooks: { some: { userId: "user-1" } },
    };
    await model.findLibraryBooksToEnrich("user-1", undefined, [], 1000, db);
    expect(findManyBooks).toHaveBeenCalledWith(expect.objectContaining({ where }));
    await expect(model.countLibraryBooksToEnrich("user-1", [], db)).resolves.toBe(4);
    expect(count).toHaveBeenCalledWith({ where });
  });

  it("lists submitted batches, oldest first", async () => {
    await model.findSubmittedBatches();
    expect(batchFindMany).toHaveBeenCalledWith({ where: { status: "SUBMITTED" }, orderBy: { createdAt: "asc" } });
  });

  it("loads the curated lists with their descriptions", async () => {
    const genres = vi.fn(async (_args: unknown) => [{ id: "g1", name: "Fantasy", description: null }]);
    const tropes = vi.fn(async (_args: unknown) => [{ id: "t1", name: "Chosen One", description: "x" }]);
    await expect(
      model.findEnrichmentLists({ genre: { findMany: genres }, trope: { findMany: tropes } } as never),
    ).resolves.toEqual({
      genres: [{ id: "g1", name: "Fantasy", description: null }],
      tropes: [{ id: "t1", name: "Chosen One", description: "x" }],
    });
  });
});
