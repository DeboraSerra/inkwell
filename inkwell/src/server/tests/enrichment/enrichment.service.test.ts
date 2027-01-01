import { beforeEach, describe, expect, it, vi } from "vitest";
import * as anthropic from "@/config/anthropic";
import { fillMissingDescription } from "@/server/books/book.service";
import * as enrichmentModel from "@/server/enrichment/enrichment.model";
import { NotFoundError, RateLimitError, ValidationError } from "@/server/errors";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";

vi.mock("@/config/anthropic");
vi.mock("@/server/books/book.service");
vi.mock("@/server/enrichment/enrichment.model");
vi.mock("@/server/rate-limit/rate-limit.service");
vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));

const {
  collectEnrichmentBatches,
  countLibraryBooksToEnrich,
  enrichBook,
  enrichImportedBooks,
  enrichLibraryBook,
  runEnrichmentCron,
  submitEnrichmentBatch,
  submitLibraryBooksBatch,
} =
  await import("@/server/enrichment/enrichment.service");
const model = vi.mocked(enrichmentModel);
const api = vi.mocked(anthropic);

const book = {
  id: "b1",
  ownerId: null,
  title: "Dune",
  subtitle: null,
  authors: ["Frank Herbert"],
  description: null,
  pageCount: 600,
  publishedYear: 1965,
  language: null,
  aiEnrichedAt: null,
  aiAttempts: 0,
};
const lists = {
  genres: [{ id: "g-sf", name: "Science Fiction", description: null }],
  tropes: [{ id: "t-chosen", name: "Chosen One", description: null }],
};
const message = (json: unknown, stop_reason = "end_turn") =>
  ({ stop_reason, content: [{ type: "text", text: JSON.stringify(json) }] }) as never;

beforeEach(() => {
  vi.resetAllMocks();
  model.findBookForEnrichment.mockResolvedValue(book);
  model.findEnrichmentLists.mockResolvedValue(lists);
  model.saveEnrichment.mockResolvedValue(true);
  api.isAnthropicApiError.mockReturnValue(true);
  api.isAnthropicConfigError.mockReturnValue(false);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("enrichBook", () => {
  it("saves only the genres and tropes on the lists, in a transaction", async () => {
    api.createMessage.mockResolvedValue(
      message({ genres: ["Science Fiction", "Space Opera"], tropes: ["Chosen One"], tags: ["Desert"] }),
    );
    await expect(enrichBook("b1")).resolves.toBe("enriched");
    expect(model.saveEnrichment).toHaveBeenCalledWith(
      "b1",
      { genreIds: ["g-sf"], tropeIds: ["t-chosen"], tags: ["desert"], lengthCategory: "LONG", language: null },
      null,
      "tx",
    );
    expect(model.recordFailedAttempt).not.toHaveBeenCalled();
  });

  it("refuses a private book without calling the API", async () => {
    model.findBookForEnrichment.mockResolvedValue({ ...book, ownerId: "user-1" });
    await expect(enrichBook("b1")).rejects.toBeInstanceOf(ValidationError);
    expect(api.createMessage).not.toHaveBeenCalled();
  });

  it("throws for a book that doesn't exist", async () => {
    model.findBookForEnrichment.mockResolvedValue(null);
    await expect(enrichBook("b1")).rejects.toBeInstanceOf(NotFoundError);
  });

  it.each([
    ["already enriched", { aiEnrichedAt: new Date() }, "already-enriched"],
    ["out of attempts", { aiAttempts: 3 }, "gave-up"],
  ])("doesn't call the API for a book %s", async (_label, change, outcome) => {
    model.findBookForEnrichment.mockResolvedValue({ ...book, ...change });
    await expect(enrichBook("b1")).resolves.toBe(outcome);
    expect(api.createMessage).not.toHaveBeenCalled();
  });

  it("counts a refusal as a failed attempt and writes nothing", async () => {
    api.createMessage.mockResolvedValue(message({ genres: [], tropes: [], tags: [] }, "refusal"));
    await expect(enrichBook("b1")).resolves.toBe("failed");
    expect(model.recordFailedAttempt).toHaveBeenCalledWith("b1", null);
    expect(model.saveEnrichment).not.toHaveBeenCalled();
  });

  it("counts an invalid reply as a failed attempt", async () => {
    api.createMessage.mockResolvedValue(message({ genres: "Science Fiction" }));
    await expect(enrichBook("b1")).resolves.toBe("failed");
    expect(model.recordFailedAttempt).toHaveBeenCalledWith("b1", null);
  });

  it("counts a failed call as a failed attempt", async () => {
    api.createMessage.mockRejectedValue(new Error("503"));
    await expect(enrichBook("b1")).resolves.toBe("failed");
    expect(model.recordFailedAttempt).toHaveBeenCalledWith("b1", null);
  });

  it("rethrows a key problem or a bug without counting it", async () => {
    api.createMessage.mockRejectedValue(new Error("401"));
    api.isAnthropicConfigError.mockReturnValue(true);
    await expect(enrichBook("b1")).rejects.toThrow("401");

    api.isAnthropicConfigError.mockReturnValue(false);
    api.isAnthropicApiError.mockReturnValue(false);
    await expect(enrichBook("b1")).rejects.toThrow("401");
    expect(model.recordFailedAttempt).not.toHaveBeenCalled();
  });

  it("reports a book enriched by another run meanwhile", async () => {
    api.createMessage.mockResolvedValue(message({ genres: [], tropes: [], tags: ["desert"] }));
    model.saveEnrichment.mockResolvedValue(false);
    await expect(enrichBook("b1")).resolves.toBe("already-enriched");
  });
});

describe("enrichLibraryBook", () => {
  const doc = { ...book, ownerId: "user-1" };
  const reply = () => api.createMessage.mockResolvedValue(message({ genres: ["Science Fiction"], tropes: [], tags: ["Desert"] }));

  it("enriches the reader's own private document, by their library entry, rate-limited", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue(doc);
    reply();
    await expect(enrichLibraryBook("user-1", "ub-1")).resolves.toBe("enriched");
    expect(model.findLibraryBookForEnrichment).toHaveBeenCalledWith("user-1", "ub-1");
    expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "AI_ENRICH");
    expect(model.saveEnrichment).toHaveBeenCalledWith("b1", expect.objectContaining({ genreIds: ["g-sf"] }), "user-1", "tx");
  });

  it("counts a failure on the document, for its owner", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue(doc);
    api.createMessage.mockRejectedValue(new Error("overloaded"));
    await expect(enrichLibraryBook("user-1", "ub-1")).resolves.toBe("failed");
    expect(model.recordFailedAttempt).toHaveBeenCalledWith("b1", "user-1");
  });

  it("is not found for another reader's entry or an unknown id", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue(null);
    await expect(enrichLibraryBook("user-1", "ub-x")).rejects.toBeInstanceOf(NotFoundError);
    expect(api.createMessage).not.toHaveBeenCalled();
  });

  it("enriches a shared book the automatic job missed, for the catalog (8.2l)", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue(book);
    reply();
    await expect(enrichLibraryBook("user-1", "ub-1")).resolves.toBe("enriched");
    expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "AI_ENRICH");
    expect(model.saveEnrichment).toHaveBeenCalledWith("b1", expect.anything(), null, "tx");
  });

  it("tries again past the attempt limit, since the reader asked", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue({ ...book, aiAttempts: 3 });
    reply();
    await expect(enrichLibraryBook("user-1", "ub-1")).resolves.toBe("enriched");
  });

  it("is not found for another reader's private book", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue({ ...book, ownerId: "user-2" });
    await expect(enrichLibraryBook("user-1", "ub-1")).rejects.toBeInstanceOf(NotFoundError);
    expect(consumeRateLimit).not.toHaveBeenCalled();
    expect(api.createMessage).not.toHaveBeenCalled();
  });

  it("does nothing for a document already enriched, without using the limit", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue({ ...doc, aiEnrichedAt: new Date() });
    await expect(enrichLibraryBook("user-1", "ub-1")).resolves.toBe("already-enriched");
    expect(consumeRateLimit).not.toHaveBeenCalled();
  });

  it("sends nothing past the rate limit", async () => {
    model.findLibraryBookForEnrichment.mockResolvedValue(doc);
    vi.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError(60));
    await expect(enrichLibraryBook("user-1", "ub-1")).rejects.toBeInstanceOf(RateLimitError);
    expect(api.createMessage).not.toHaveBeenCalled();
  });
});

describe("submitLibraryBooksBatch", () => {
  const docs = [
    { ...book, id: "d1", ownerId: "user-1" },
    { ...book, id: "d2", ownerId: "user-1" },
  ];

  it("sends the reader's selected documents as one batch with its owner, counted once", async () => {
    model.findPendingBookIds.mockResolvedValue(["p1"]);
    model.findLibraryBooksToEnrich.mockResolvedValue(docs);
    api.createBatch.mockResolvedValue({ id: "msgbatch_9" } as never);
    await expect(submitLibraryBooksBatch("user-1", ["ub-1", "ub-2", "ub-3"])).resolves.toEqual({ sent: 2 });
    expect(consumeRateLimit).toHaveBeenCalledTimes(1);
    expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "AI_ENRICH");
    expect(model.findLibraryBooksToEnrich).toHaveBeenCalledWith("user-1", ["ub-1", "ub-2", "ub-3"], ["p1"], expect.any(Number));
    expect(api.createBatch.mock.calls[0]?.[0].map((request: { custom_id: string }) => request.custom_id)).toEqual(["d1", "d2"]);
    expect(model.createEnrichmentBatch).toHaveBeenCalledWith("msgbatch_9", ["d1", "d2"], "user-1");
  });

  it("sends every waiting document when no entries are given", async () => {
    model.findPendingBookIds.mockResolvedValue([]);
    model.findLibraryBooksToEnrich.mockResolvedValue(docs);
    api.createBatch.mockResolvedValue({ id: "msgbatch_9" } as never);
    await expect(submitLibraryBooksBatch("user-1")).resolves.toEqual({ sent: 2 });
    expect(model.findLibraryBooksToEnrich).toHaveBeenCalledWith("user-1", undefined, [], expect.any(Number));
  });

  it("sends shared books and the reader's documents as two batches, each with its owner", async () => {
    model.findPendingBookIds.mockResolvedValue([]);
    model.findLibraryBooksToEnrich.mockResolvedValue([{ ...book, id: "s1" }, docs[0], { ...book, id: "s2" }]);
    api.createBatch.mockResolvedValueOnce({ id: "msgbatch_shared" } as never);
    api.createBatch.mockResolvedValueOnce({ id: "msgbatch_own" } as never);
    await expect(submitLibraryBooksBatch("user-1", ["ub-1", "ub-2", "ub-3"])).resolves.toEqual({ sent: 3 });
    expect(consumeRateLimit).toHaveBeenCalledTimes(1);
    expect(model.createEnrichmentBatch).toHaveBeenCalledWith("msgbatch_shared", ["s1", "s2"], null);
    expect(model.createEnrichmentBatch).toHaveBeenCalledWith("msgbatch_own", ["d1"], "user-1");
  });

  it("counts the reader's books that could be sent, leaving out pending ones", async () => {
    model.findPendingBookIds.mockResolvedValue(["p1"]);
    model.countLibraryBooksToEnrich.mockResolvedValue(7);
    await expect(countLibraryBooksToEnrich("user-1")).resolves.toBe(7);
    expect(model.countLibraryBooksToEnrich).toHaveBeenCalledWith("user-1", ["p1"]);
  });

  it("sends nothing when no selected book is a document waiting for it", async () => {
    model.findPendingBookIds.mockResolvedValue([]);
    model.findLibraryBooksToEnrich.mockResolvedValue([]);
    await expect(submitLibraryBooksBatch("user-1", ["ub-1"])).resolves.toEqual({ sent: 0 });
    expect(api.createBatch).not.toHaveBeenCalled();
  });

  it("sends nothing past the rate limit", async () => {
    vi.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError(60));
    await expect(submitLibraryBooksBatch("user-1", ["ub-1"])).rejects.toBeInstanceOf(RateLimitError);
    expect(model.findLibraryBooksToEnrich).not.toHaveBeenCalled();
  });
});

describe("submitEnrichmentBatch", () => {
  beforeEach(() => {
    model.findBooksNeedingSynopsis.mockResolvedValue([]);
    model.findPendingBookIds.mockResolvedValue(["pending-1"]);
    model.findBooksToEnrich.mockResolvedValue([book, { ...book, id: "b2" }]);
    api.createBatch.mockResolvedValue({ id: "msgbatch_1" } as never);
  });

  it("sends each book keyed by its id, with the lists cached, and records the batch", async () => {
    await expect(submitEnrichmentBatch()).resolves.toEqual({ batchId: "msgbatch_1", books: 2 });
    expect(model.findBooksToEnrich).toHaveBeenCalledWith(3, 1000, ["pending-1"], undefined);
    const requests = api.createBatch.mock.calls[0][0];
    expect(requests.map((request) => request.custom_id)).toEqual(["b1", "b2"]);
    expect(requests[0].params.system).toEqual([expect.objectContaining({ cache_control: { type: "ephemeral" } })]);
    expect(model.createEnrichmentBatch).toHaveBeenCalledWith("msgbatch_1", ["b1", "b2"]);
  });

  it("looks up missing synopses first, for the same books", async () => {
    const needing = { id: "b3", ownerId: null, isbn13: "9780441013593" } as never;
    model.findBooksNeedingSynopsis.mockResolvedValue([needing]);
    await submitEnrichmentBatch(["b1", "b3"]);
    expect(model.findBooksNeedingSynopsis).toHaveBeenCalledWith(3, 40, ["b1", "b3"]);
    expect(fillMissingDescription).toHaveBeenCalledWith(needing);
    expect(model.findBooksToEnrich).toHaveBeenCalledWith(3, 1000, ["pending-1"], ["b1", "b3"]);
  });

  it("sends nothing when no book is left", async () => {
    model.findBooksToEnrich.mockResolvedValue([]);
    await expect(submitEnrichmentBatch()).resolves.toBeNull();
    expect(api.createBatch).not.toHaveBeenCalled();
  });

  it("does nothing for an import with no shared books", async () => {
    await expect(submitEnrichmentBatch([])).resolves.toBeNull();
    expect(model.findBooksToEnrich).not.toHaveBeenCalled();
  });
});

describe("enrichImportedBooks", () => {
  it("logs a failure instead of failing the import", async () => {
    model.findBooksNeedingSynopsis.mockRejectedValue(new Error("database down"));
    await expect(enrichImportedBooks(["b1"])).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe("collectEnrichmentBatches", () => {
  const batch = { id: "row-1", anthropicBatchId: "msgbatch_1", bookIds: ["b1", "b2", "b3", "b4"], ownerId: null };
  const results = (...items: unknown[]) =>
    (async function* () {
      yield* items;
    })() as never;
  const succeeded = (customId: string, json: unknown) => ({
    custom_id: customId,
    result: { type: "succeeded", message: message(json) },
  });

  beforeEach(() => {
    model.findSubmittedBatches.mockResolvedValue([batch] as never);
    api.retrieveBatch.mockResolvedValue({ processing_status: "ended" } as never);
  });

  it("writes each result to the book named by its custom_id, and marks the batch collected", async () => {
    model.findBookForEnrichment.mockImplementation(((id: string) => Promise.resolve({ ...book, id })) as never);
    api.batchResults.mockResolvedValue(
      results(
        { custom_id: "b3", result: { type: "errored", error: { type: "error" } } },
        succeeded("b2", { genres: ["Science Fiction"], tropes: [], tags: ["desert"] }),
        { custom_id: "b4", result: { type: "expired" } },
        succeeded("b1", { genres: "bad" }),
      ),
    );
    await expect(collectEnrichmentBatches()).resolves.toEqual({ batches: 1, enriched: 1, failed: 2, skipped: 1 });
    expect(model.saveEnrichment).toHaveBeenCalledTimes(1);
    expect(model.saveEnrichment).toHaveBeenCalledWith("b2", expect.objectContaining({ genreIds: ["g-sf"] }), null, "tx");
    expect(model.recordFailedAttempt.mock.calls.map((call) => call[0]).sort()).toEqual(["b1", "b3"]);
    expect(model.markBatchCollected).toHaveBeenCalledWith("row-1");
  });

  it("writes a reader's documents batch to their own books only", async () => {
    model.findSubmittedBatches.mockResolvedValue([{ ...batch, bookIds: ["d1", "d2", "d3"], ownerId: "user-1" }] as never);
    const owners: Record<string, string | null> = { d1: "user-1", d2: "someone-else", d3: null };
    model.findBookForEnrichment.mockImplementation(((id: string) => Promise.resolve({ ...book, id, ownerId: owners[id] })) as never);
    const reply = { genres: ["Science Fiction"], tropes: [], tags: ["desert"] };
    api.batchResults.mockResolvedValue(
      results(succeeded("d1", reply), succeeded("d2", reply), succeeded("d3", reply), {
        custom_id: "d1",
        result: { type: "errored", error: { type: "error" } },
      }),
    );
    await collectEnrichmentBatches();
    expect(model.saveEnrichment).toHaveBeenCalledTimes(1);
    expect(model.saveEnrichment).toHaveBeenCalledWith("d1", expect.objectContaining({ genreIds: ["g-sf"] }), "user-1", "tx");
    expect(model.recordFailedAttempt).toHaveBeenCalledWith("d1", "user-1");
  });

  it("ignores a result for a book the batch wasn't sent with", async () => {
    api.batchResults.mockResolvedValue(results(succeeded("someone-else", { genres: [], tropes: [], tags: ["x"] })));
    await collectEnrichmentBatches();
    expect(model.findBookForEnrichment).not.toHaveBeenCalled();
    expect(model.saveEnrichment).not.toHaveBeenCalled();
  });

  it("never writes to a book that became private", async () => {
    model.findBookForEnrichment.mockResolvedValue({ ...book, ownerId: "user-1" });
    api.batchResults.mockResolvedValue(results(succeeded("b1", { genres: [], tropes: [], tags: ["x"] })));
    await collectEnrichmentBatches();
    expect(model.saveEnrichment).not.toHaveBeenCalled();
  });

  it("leaves a batch that's still processing", async () => {
    api.retrieveBatch.mockResolvedValue({ processing_status: "in_progress" } as never);
    await expect(collectEnrichmentBatches()).resolves.toMatchObject({ batches: 0 });
    expect(api.batchResults).not.toHaveBeenCalled();
    expect(model.markBatchCollected).not.toHaveBeenCalled();
  });
});

describe("runEnrichmentCron", () => {
  it("collects first, then sends the backlog", async () => {
    model.findSubmittedBatches.mockResolvedValue([]);
    model.findBooksNeedingSynopsis.mockResolvedValue([]);
    model.findPendingBookIds.mockResolvedValue([]);
    model.findBooksToEnrich.mockResolvedValue([]);
    await expect(runEnrichmentCron()).resolves.toEqual({
      collected: { batches: 0, enriched: 0, failed: 0, skipped: 0 },
      submitted: null,
    });
  });
});
