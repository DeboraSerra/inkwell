import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import * as enrichmentService from "@/server/enrichment/enrichment.service";
import { NotFoundError, RateLimitError } from "@/server/errors";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/enrichment/enrichment.service");

const { countDocumentsToEnrich, enrichAllDocuments, enrichDocument, enrichDocuments } = await import("@/server/enrichment/enrichment.controller");
const service = vi.mocked(enrichmentService);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("enrichDocument", () => {
  it("enriches the signed-in reader's document and says so", async () => {
    service.enrichOwnDocument.mockResolvedValue("enriched");
    await expect(enrichDocument("ub-1")).resolves.toEqual({ message: "Genres, tropes and tags added." });
    expect(service.enrichOwnDocument).toHaveBeenCalledWith("user-1", "ub-1");
    expect(revalidatePath).toHaveBeenCalledWith("/books/shelves");
  });

  it.each([
    ["already-enriched", { message: "It already has its genres and tags." }],
    ["failed", { error: "Couldn't get genres and tags this time. Try again later." }],
    ["gave-up", { error: "This document couldn't be enriched after several tries." }],
  ] as const)("reports %s", async (outcome, result) => {
    service.enrichOwnDocument.mockResolvedValue(outcome);
    await expect(enrichDocument("ub-1")).resolves.toEqual(result);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([[undefined], [""], [42], ["x".repeat(65)]])("refuses %j without calling the service", async (id) => {
    await expect(enrichDocument(id)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.enrichOwnDocument).not.toHaveBeenCalled();
  });

  it("shows a domain error's message, the rate limit included", async () => {
    service.enrichOwnDocument.mockRejectedValue(new NotFoundError("Book not found"));
    await expect(enrichDocument("ub-1")).resolves.toEqual({ error: "Book not found" });
    service.enrichOwnDocument.mockRejectedValue(new RateLimitError(60));
    await expect(enrichDocument("ub-1")).resolves.toMatchObject({ error: expect.any(String) });
  });

  it("rethrows anything else", async () => {
    service.enrichOwnDocument.mockRejectedValue(new Error("bug"));
    await expect(enrichDocument("ub-1")).rejects.toThrow("bug");
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(enrichDocument("ub-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(service.enrichOwnDocument).not.toHaveBeenCalled();
  });
});

describe("enrichDocuments", () => {
  it("sends the selected entries for the signed-in reader and says how many went", async () => {
    service.submitOwnDocumentsBatch.mockResolvedValue({ sent: 2 });
    await expect(enrichDocuments(["ub-1", "ub-2"])).resolves.toEqual({
      message: "Sent 2 documents to the AI. Their genres and tags appear within a day.",
    });
    expect(service.submitOwnDocumentsBatch).toHaveBeenCalledWith("user-1", ["ub-1", "ub-2"]);
    service.submitOwnDocumentsBatch.mockResolvedValue({ sent: 1 });
    await expect(enrichDocuments(["ub-1"])).resolves.toMatchObject({ message: expect.stringContaining("Sent 1 document to") });
  });

  it("says when nothing selected could be sent", async () => {
    service.submitOwnDocumentsBatch.mockResolvedValue({ sent: 0 });
    await expect(enrichDocuments(["ub-1"])).resolves.toEqual({
      error: "None of the selected books are documents waiting for genres and tags.",
    });
  });

  it.each([[undefined], [[]], ["ub-1"], [Array.from({ length: 201 }, (_, i) => `ub-${i}`)]])(
    "refuses %j without calling the service",
    async (ids) => {
      await expect(enrichDocuments(ids)).resolves.toEqual({ error: "That request isn't valid." });
      expect(service.submitOwnDocumentsBatch).not.toHaveBeenCalled();
    },
  );

  it("shows the rate limit's message and rethrows anything else", async () => {
    service.submitOwnDocumentsBatch.mockRejectedValue(new RateLimitError(60));
    await expect(enrichDocuments(["ub-1"])).resolves.toMatchObject({ error: expect.any(String) });
    service.submitOwnDocumentsBatch.mockRejectedValue(new Error("bug"));
    await expect(enrichDocuments(["ub-1"])).rejects.toThrow("bug");
  });
});

describe("enrichAllDocuments", () => {
  it("sends every waiting document of the signed-in reader", async () => {
    service.submitOwnDocumentsBatch.mockResolvedValue({ sent: 25 });
    await expect(enrichAllDocuments()).resolves.toEqual({
      message: "Sent 25 documents to the AI. Their genres and tags appear within a day.",
    });
    expect(service.submitOwnDocumentsBatch).toHaveBeenCalledWith("user-1", undefined);
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(enrichAllDocuments()).rejects.toThrow("NEXT_REDIRECT");
    expect(service.submitOwnDocumentsBatch).not.toHaveBeenCalled();
  });
});

describe("countDocumentsToEnrich", () => {
  it("counts the signed-in reader's waiting documents", async () => {
    service.countOwnDocumentsToEnrich.mockResolvedValue(25);
    await expect(countDocumentsToEnrich()).resolves.toBe(25);
    expect(service.countOwnDocumentsToEnrich).toHaveBeenCalledWith("user-1");
  });
});
