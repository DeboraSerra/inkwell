import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import * as enrichmentService from "@/server/enrichment/enrichment.service";
import { NotFoundError, RateLimitError } from "@/server/errors";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/enrichment/enrichment.service");

const { countBooksToEnrich, enrichAllLibraryBooks, enrichLibraryBook, enrichLibraryBooks } = await import("@/server/enrichment/enrichment.controller");
const service = vi.mocked(enrichmentService);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("enrichLibraryBook", () => {
  it("enriches the signed-in reader's document and says so", async () => {
    service.enrichLibraryBook.mockResolvedValue("enriched");
    await expect(enrichLibraryBook("ub-1")).resolves.toEqual({ message: "Genres, tropes and tags added." });
    expect(service.enrichLibraryBook).toHaveBeenCalledWith("user-1", "ub-1");
    expect(revalidatePath).toHaveBeenCalledWith("/books/shelves");
  });

  it.each([
    ["already-enriched", { message: "It already has its genres and tags." }],
    ["failed", { error: "Couldn't get genres and tags this time. Try again later." }],
    ["gave-up", { error: "This book couldn't be enriched after several tries." }],
  ] as const)("reports %s", async (outcome, result) => {
    service.enrichLibraryBook.mockResolvedValue(outcome);
    await expect(enrichLibraryBook("ub-1")).resolves.toEqual(result);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([[undefined], [""], [42], ["x".repeat(65)]])("refuses %j without calling the service", async (id) => {
    await expect(enrichLibraryBook(id)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.enrichLibraryBook).not.toHaveBeenCalled();
  });

  it("shows a domain error's message, the rate limit included", async () => {
    service.enrichLibraryBook.mockRejectedValue(new NotFoundError("Book not found"));
    await expect(enrichLibraryBook("ub-1")).resolves.toEqual({ error: "Book not found" });
    service.enrichLibraryBook.mockRejectedValue(new RateLimitError(60));
    await expect(enrichLibraryBook("ub-1")).resolves.toMatchObject({ error: expect.any(String) });
  });

  it("rethrows anything else", async () => {
    service.enrichLibraryBook.mockRejectedValue(new Error("bug"));
    await expect(enrichLibraryBook("ub-1")).rejects.toThrow("bug");
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(enrichLibraryBook("ub-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(service.enrichLibraryBook).not.toHaveBeenCalled();
  });
});

describe("enrichLibraryBooks", () => {
  it("sends the selected entries for the signed-in reader and says how many went", async () => {
    service.submitLibraryBooksBatch.mockResolvedValue({ sent: 2 });
    await expect(enrichLibraryBooks(["ub-1", "ub-2"])).resolves.toEqual({
      message: "Sent 2 books to the AI. Their genres and tags appear within a day.",
    });
    expect(service.submitLibraryBooksBatch).toHaveBeenCalledWith("user-1", ["ub-1", "ub-2"]);
    service.submitLibraryBooksBatch.mockResolvedValue({ sent: 1 });
    await expect(enrichLibraryBooks(["ub-1"])).resolves.toMatchObject({ message: expect.stringContaining("Sent 1 book to") });
  });

  it("says when nothing selected could be sent", async () => {
    service.submitLibraryBooksBatch.mockResolvedValue({ sent: 0 });
    await expect(enrichLibraryBooks(["ub-1"])).resolves.toEqual({
      error: "None of the selected books are waiting for genres and tags.",
    });
  });

  it.each([[undefined], [[]], ["ub-1"], [Array.from({ length: 201 }, (_, i) => `ub-${i}`)]])(
    "refuses %j without calling the service",
    async (ids) => {
      await expect(enrichLibraryBooks(ids)).resolves.toEqual({ error: "That request isn't valid." });
      expect(service.submitLibraryBooksBatch).not.toHaveBeenCalled();
    },
  );

  it("shows the rate limit's message and rethrows anything else", async () => {
    service.submitLibraryBooksBatch.mockRejectedValue(new RateLimitError(60));
    await expect(enrichLibraryBooks(["ub-1"])).resolves.toMatchObject({ error: expect.any(String) });
    service.submitLibraryBooksBatch.mockRejectedValue(new Error("bug"));
    await expect(enrichLibraryBooks(["ub-1"])).rejects.toThrow("bug");
  });
});

describe("enrichAllLibraryBooks", () => {
  it("sends every waiting book of the signed-in reader", async () => {
    service.submitLibraryBooksBatch.mockResolvedValue({ sent: 25 });
    await expect(enrichAllLibraryBooks()).resolves.toEqual({
      message: "Sent 25 books to the AI. Their genres and tags appear within a day.",
    });
    expect(service.submitLibraryBooksBatch).toHaveBeenCalledWith("user-1", undefined);
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(enrichAllLibraryBooks()).rejects.toThrow("NEXT_REDIRECT");
    expect(service.submitLibraryBooksBatch).not.toHaveBeenCalled();
  });
});

describe("countBooksToEnrich", () => {
  it("counts the signed-in reader's waiting documents", async () => {
    service.countLibraryBooksToEnrich.mockResolvedValue(25);
    await expect(countBooksToEnrich()).resolves.toBe(25);
    expect(service.countLibraryBooksToEnrich).toHaveBeenCalledWith("user-1");
  });
});
