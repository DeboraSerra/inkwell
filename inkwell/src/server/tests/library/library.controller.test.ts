import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadingStatus } from "@/generated/prisma/enums";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError, RateLimitError, ValidationError } from "@/server/errors";
import * as libraryService from "@/server/library/library.service";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// `after` needs a live request; here it just records what's scheduled.
const scheduled = vi.hoisted(() => [] as (() => unknown)[]);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => scheduled.push(task),
}));
const request = vi.hoisted(() => ({ cookie: undefined as string | undefined, userAgent: "", set: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (request.cookie === undefined ? undefined : { value: request.cookie }),
    set: request.set,
  }),
  headers: async () => new Headers({ "user-agent": request.userAgent }),
}));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/library/library.service");
vi.mock("@/server/rate-limit/rate-limit.service");

const { addBookByIsbn, addManualBook, addSearchBook, previewSearchResult, changeBookFormats, loadShelf, lookUpIsbn, rememberShelfPageSize, rememberTopicScope, changeBookStatus, editBook, editBookReads, heartBook, moveBooks, moveBookWithDates, removeBook, removeBooks } = await import(
  "@/server/library/library.controller"
);
const service = vi.mocked(libraryService);

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
};
const valid = { title: "The Hobbit", authors: "J.R.R. Tolkien", formats: "PHYSICAL" };
const added = (status: ReadingStatus, created: boolean) =>
  ({ book: { title: "The Hobbit" }, userBook: { status }, created }) as never;

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

beforeEach(() => {
  scheduled.length = 0;
  vi.resetAllMocks();
  request.cookie = undefined;
  request.userAgent = DESKTOP;
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("addManualBook", () => {
  it("adds the book for the signed-in user only", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.TO_READ, true));
    const state = await addManualBook({}, form({ ...valid, userId: "someone-else" }));
    expect(state).toEqual({ message: "Added “The Hobbit” to TBR." });
    expect(service.addManualBook).toHaveBeenCalledWith(
      "user-1",
      { title: "The Hobbit", authors: ["J.R.R. Tolkien"] },
      ["PHYSICAL"],
      undefined,
      { started: undefined, ended: undefined },
      undefined,
      [],
      undefined,
    );
  });

  it("saves the synopsis and enriches after the response, not as part of the add", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.TO_READ, true));
    await addManualBook({}, form(valid));
    expect(service.finishAdd).not.toHaveBeenCalled();
    expect(scheduled).toHaveLength(1);
    await scheduled[0]();
    expect(service.finishAdd).toHaveBeenCalledWith("user-1", added(ReadingStatus.TO_READ, true));
  });

  it("passes an audiobook's length", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.TO_READ, true));
    await addManualBook({}, form({ ...valid, formats: "AUDIO", audioHours: "1", audioMinutes: "5" }));
    expect(service.addManualBook).toHaveBeenCalledWith("user-1", expect.anything(), ["AUDIO"], undefined, expect.anything(), 65, [], undefined);
  });

  it("passes the chosen status and names its list", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.FINISHED, true));
    const state = await addManualBook({}, form({ title: "x", authors: "y", status: "FINISHED" }));
    expect(state.message).toContain("to Finished");
    expect(service.addManualBook).toHaveBeenCalledWith(
      "user-1",
      { title: "x", authors: ["y"] },
      [],
      "FINISHED",
      { started: undefined, ended: undefined },
      undefined,
      [],
      undefined,
    );
  });

  it("keeps the chosen status on a rejected form", async () => {
    const state = await addManualBook({}, form({ ...valid, status: "DNF", isbn: "nope" }));
    expect(state.values?.status).toBe("DNF");
  });

  it("names the Wishlist when no format is ticked", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.WISHLIST, true));
    const state = await addManualBook({}, form({ title: "x", authors: "y" }));
    expect(state.message).toContain("to Wishlist");
  });

  it("says so when the book is already in the library", async () => {
    service.addManualBook.mockResolvedValue(added(ReadingStatus.FINISHED, false));
    const state = await addManualBook({}, form(valid));
    expect(state.message).toContain("already in your library, on Finished");
  });

  it("returns validation errors and what was typed, without calling the service", async () => {
    const state = await addManualBook({}, form({ ...valid, isbn: "nope" }));
    expect(state.error).toBe("That ISBN isn't valid.");
    expect(state.values).toMatchObject({ title: "The Hobbit", isbn: "nope", formats: ["PHYSICAL"] });
    expect(service.addManualBook).not.toHaveBeenCalled();
  });

  it("checks the user before anything else", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(addManualBook({}, form(valid))).rejects.toThrow("NEXT_REDIRECT");
    expect(service.addManualBook).not.toHaveBeenCalled();
  });

  it("shows domain errors and rethrows anything else", async () => {
    service.addManualBook.mockRejectedValueOnce(new NotFoundError("Gone"));
    await expect(addManualBook({}, form(valid))).resolves.toMatchObject({ error: "Gone" });
    service.addManualBook.mockRejectedValueOnce(new Error("bug"));
    await expect(addManualBook({}, form(valid))).rejects.toThrow("bug");
  });
});

describe("shelf actions", () => {
  const row = { id: "ub-1", status: ReadingStatus.FINISHED, formats: [] };

  it("changes a status for the signed-in user", async () => {
    service.updateStatus.mockResolvedValue(row as never);
    await expect(changeBookStatus("ub-1", "FINISHED")).resolves.toEqual({ book: row });
    expect(service.updateStatus).toHaveBeenCalledWith("user-1", "ub-1", "FINISHED", null, undefined);
  });

  it("passes the reader's day on, for a move to DNF to record", async () => {
    service.updateStatus.mockResolvedValue(row as never);
    await changeBookStatus("ub-1", "DNF", "2026-11-28");
    expect(service.updateStatus).toHaveBeenCalledWith("user-1", "ub-1", "DNF", null, new Date("2026-11-28T00:00:00Z"));
  });

  it.each(["not a date", "2999-01-01", "2026-02-30"])("drops a day that isn't valid (%s)", async (today) => {
    service.updateStatus.mockResolvedValue(row as never);
    await changeBookStatus("ub-1", "DNF", today);
    expect(service.updateStatus).toHaveBeenCalledWith("user-1", "ub-1", "DNF", null, undefined);
  });

  it("changes formats for the signed-in user", async () => {
    service.updateFormats.mockResolvedValue(row as never);
    await changeBookFormats("ub-1", ["EBOOK"]);
    expect(service.updateFormats).toHaveBeenCalledWith("user-1", "ub-1", ["EBOOK"]);
  });

  it("reports how many books moved and were skipped", async () => {
    service.updateStatuses.mockResolvedValue({ moved: ["a"], skipped: [{ userBookId: "b", reason: "x" }] });
    await expect(moveBooks(["a", "b"], "FINISHED")).resolves.toEqual({ moved: ["a"], skipped: 1 });
  });

  it.each([
    ["a bad status", () => changeBookStatus("ub-1", "LOST" as never)],
    ["an empty id", () => changeBookStatus("", "FINISHED")],
    ["a bad format", () => changeBookFormats("ub-1", ["KINDLE"] as never)],
    ["no books to move", () => moveBooks([], "FINISHED")],
    ["ids that aren't text", () => moveBooks([{}] as never, "FINISHED")],
  ])("rejects %s without calling the service", async (_name, run) => {
    await expect(run()).resolves.toMatchObject({ error: expect.any(String) });
    expect(service.updateStatus).not.toHaveBeenCalled();
    expect(service.updateFormats).not.toHaveBeenCalled();
    expect(service.updateStatuses).not.toHaveBeenCalled();
  });

  it("requires a user on every action", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(changeBookStatus("a", "FINISHED")).rejects.toThrow("NEXT_REDIRECT");
    await expect(changeBookFormats("a", [])).rejects.toThrow("NEXT_REDIRECT");
    await expect(moveBooks(["a"], "FINISHED")).rejects.toThrow("NEXT_REDIRECT");
  });

  it("shows domain errors from a move", async () => {
    service.updateStatus.mockRejectedValueOnce(new NotFoundError("Gone"));
    await expect(changeBookStatus("a", "FINISHED")).resolves.toEqual({ error: "Gone" });
    service.updateStatuses.mockRejectedValueOnce(new Error("bug"));
    await expect(moveBooks(["a"], "FINISHED")).rejects.toThrow("bug");
  });
});

describe("editBook", () => {
  it("edits for the signed-in user and reads every format", async () => {
    service.editUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.READING, formats: ["EBOOK"] } as never);
    const data = form({ status: "READING", pageCount: "310", startedYear: "2026", userBookId: "other" });
    data.append("formats", "EBOOK");
    await expect(editBook("ub-1", data)).resolves.toEqual({
      book: { id: "ub-1", status: ReadingStatus.READING, formats: ["EBOOK"] },
    });
    expect(service.editUserBook).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      expect.objectContaining({ formats: ["EBOOK"], status: "READING", pageCount: 310 }),
    );
  });

  it("reads authors and cover, with semicolons between authors", async () => {
    service.editUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.WISHLIST, formats: [] } as never);
    await editBook("ub-1", form({ authors: "Ann Lee; Lee, Bo", coverUrl: "https://example.test/c.jpg" }));
    expect(service.editUserBook).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      expect.objectContaining({ authors: ["Ann Lee", "Lee, Bo"], coverUrl: "https://example.test/c.jpg" }),
    );
  });

  it("treats blank authors and cover as not given", async () => {
    service.editUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.WISHLIST, formats: [] } as never);
    await editBook("ub-1", form({ authors: "", coverUrl: "" }));
    expect(service.editUserBook).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      expect.objectContaining({ authors: undefined, coverUrl: undefined }),
    );
  });

  it("treats a blank status and page count as not given", async () => {
    service.editUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.WISHLIST, formats: [] } as never);
    await editBook("ub-1", form({ status: "", pageCount: "" }));
    expect(service.editUserBook).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      expect.objectContaining({ status: undefined, pageCount: undefined }),
    );
  });

  it.each([
    ["a bad page count", { pageCount: "0" }, "Enter a page count of at least 1."],
    ["an http cover", { coverUrl: "http://example.test/c.jpg" }, "The cover URL must start with https://."],
    ["only separators as authors", { authors: " ; ; " }, "Enter at least one author."],
    ["a date after the end", { status: "FINISHED", startedYear: "2025", endedYear: "2024" }, "The start date can't be after the finish date."],
  ])("rejects %s", async (_name, fields, error) => {
    await expect(editBook("ub-1", form(fields))).resolves.toEqual({ error });
    expect(service.editUserBook).not.toHaveBeenCalled();
  });

  it("shows a domain error", async () => {
    service.editUserBook.mockRejectedValue(new NotFoundError("Book not found in your library"));
    await expect(editBook("ub-1", form({}))).resolves.toEqual({ error: "Book not found in your library" });
  });
});

describe("removeBook", () => {
  it("removes for the signed-in user", async () => {
    await expect(removeBook("ub-1")).resolves.toEqual({});
    expect(service.removeUserBook).toHaveBeenCalledWith("user-1", "ub-1");
  });

  it("rejects an invalid id", async () => {
    await expect(removeBook("")).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.removeUserBook).not.toHaveBeenCalled();
  });

  it("shows a domain error", async () => {
    service.removeUserBook.mockRejectedValue(new NotFoundError("Book not found in your library"));
    await expect(removeBook("ub-1")).resolves.toEqual({ error: "Book not found in your library" });
  });
});

describe("moveBookWithDates", () => {
  it("moves for the signed-in user with the chosen dates", async () => {
    service.moveUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.FINISHED, formats: [], finishedReadId: "r1" } as never);
    const result = await moveBookWithDates("ub-1", ReadingStatus.FINISHED, form({ endedYear: "2025" }));
    expect(result.book).toMatchObject({ status: ReadingStatus.FINISHED, finishedReadId: "r1" });
    expect(service.moveUserBook).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      ReadingStatus.FINISHED,
      expect.objectContaining({ ended: expect.objectContaining({ precision: "YEAR" }) }),
    );
  });

  it("allows no dates at all", async () => {
    service.moveUserBook.mockResolvedValue({ id: "ub-1", status: ReadingStatus.READING, formats: [] } as never);
    await moveBookWithDates("ub-1", ReadingStatus.READING, form({ startedYear: "" }));
    expect(service.moveUserBook).toHaveBeenCalledWith("user-1", "ub-1", ReadingStatus.READING, {
      started: undefined,
      ended: undefined,
    });
  });

  it("rejects bad dates and statuses without dates", async () => {
    const dates = form({ startedYear: "2025", endedYear: "2024" });
    await expect(moveBookWithDates("ub-1", ReadingStatus.FINISHED, dates)).resolves.toEqual({
      error: "The start date can't be after the finish date.",
    });
    const { error } = await moveBookWithDates("ub-1", ReadingStatus.DNF, form({}));
    expect(error).toBeTruthy();
    expect(service.moveUserBook).not.toHaveBeenCalled();
  });
});

describe("removeBooks", () => {
  it("removes for the signed-in user and reports how many", async () => {
    service.removeUserBooks.mockResolvedValue(2);
    await expect(removeBooks(["ub-1", "ub-2"])).resolves.toEqual({ removed: 2 });
    expect(service.removeUserBooks).toHaveBeenCalledWith("user-1", ["ub-1", "ub-2"]);
  });

  it.each([[[]], [[""]], ["ub-1"]])("rejects an invalid list: %j", async (ids) => {
    await expect(removeBooks(ids as string[])).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.removeUserBooks).not.toHaveBeenCalled();
  });

  it("shows a domain error", async () => {
    service.removeUserBooks.mockImplementation(() => {
      throw new ValidationError("You can delete up to 30 books at once.");
    });
    await expect(removeBooks(["ub-1"])).resolves.toEqual({ error: "You can delete up to 30 books at once." });
  });
});

describe("add by ISBN", () => {
  const preview = { isbn13: "9780441013593", title: "Dune", authors: ["Frank Herbert"], from: "OPEN_LIBRARY" as const };

  describe("lookUpIsbn", () => {
    it("previews for the signed-in user and counts toward the limit", async () => {
      service.previewIsbn.mockResolvedValue({ found: true, preview });
      await expect(lookUpIsbn(" 978-0-441-01359-3 ")).resolves.toEqual({ preview });
      expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "ISBN_LOOKUP");
      expect(service.previewIsbn).toHaveBeenCalledWith("user-1", "978-0-441-01359-3");
    });

    it("returns the cleaned ISBN when nothing is found", async () => {
      service.previewIsbn.mockResolvedValue({ found: false, isbn13: "9780441013593" });
      await expect(lookUpIsbn("0441013597")).resolves.toEqual({ notFound: { isbn13: "9780441013593" } });
    });

    it.each([[""], ["   "], [42], [null], ["9".repeat(31)]])("rejects %j without a lookup", async (isbn) => {
      const result = await lookUpIsbn(isbn);
      expect(result.error).toBeTruthy();
      expect(consumeRateLimit).not.toHaveBeenCalled();
      expect(service.previewIsbn).not.toHaveBeenCalled();
    });

    it("shows domain errors, such as an invalid ISBN or the rate limit", async () => {
      service.previewIsbn.mockRejectedValue(new ValidationError("Enter a valid ISBN-10 or ISBN-13."));
      await expect(lookUpIsbn("123")).resolves.toEqual({ error: "Enter a valid ISBN-10 or ISBN-13." });

      vi.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError(20));
      await expect(lookUpIsbn("123")).resolves.toEqual({ error: "Too many lookups. Try again in a minute." });
    });

    it("rethrows anything else", async () => {
      service.previewIsbn.mockRejectedValue(new Error("bug"));
      await expect(lookUpIsbn("0441013597")).rejects.toThrow("bug");
    });
  });

  describe("addBookByIsbn", () => {
    it("adds by ISBN with the reader's choices, and never takes book details from the form", async () => {
      service.addBookByIsbn.mockResolvedValue(added(ReadingStatus.FINISHED, true));
      const state = await addBookByIsbn(
        {},
        form({ isbn: "0441013597", formats: "EBOOK", status: "FINISHED", endedYear: "2024", title: "Fake title" }),
      );
      expect(state.message).toContain("to Finished");
      expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "ISBN_LOOKUP");
      // The synopsis and enrichment run after the response, not as part of the add.
      expect(service.finishAdd).not.toHaveBeenCalled();
      expect(scheduled).toHaveLength(1);
      await scheduled[0]();
      expect(service.finishAdd).toHaveBeenCalledWith("user-1", added(ReadingStatus.FINISHED, true));
      expect(service.addBookByIsbn).toHaveBeenCalledWith("user-1", "0441013597", {
        formats: ["EBOOK"],
        status: "FINISHED",
        dates: { started: undefined, ended: expect.objectContaining({ precision: "YEAR" }) },
        pastReads: [],
      });
    });

    it("says when the book was already in the library", async () => {
      service.addBookByIsbn.mockResolvedValue(added(ReadingStatus.TO_READ, false));
      const state = await addBookByIsbn({}, form({ isbn: "0441013597", formats: "EBOOK" }));
      expect(state.message).toContain("already in your library, on TBR");
    });

    it.each([
      ["no ISBN", { formats: "EBOOK" }],
      ["a bad format", { isbn: "0441013597", formats: "SCROLL" }],
      ["a bad status", { isbn: "0441013597", status: "WISHLIST" }],
      ["a future date", { isbn: "0441013597", status: "FINISHED", endedYear: "2999" }],
    ])("rejects %s and keeps the choices", async (_label, fields) => {
      const state = await addBookByIsbn({}, form(fields));
      expect(state.error).toBeTruthy();
      expect(state.values).toBeDefined();
      expect(service.addBookByIsbn).not.toHaveBeenCalled();
    });

    it("shows a miss as an error", async () => {
      service.addBookByIsbn.mockRejectedValue(new NotFoundError("We couldn't find a book with that ISBN."));
      const state = await addBookByIsbn({}, form({ isbn: "0441013597" }));
      expect(state.error).toBe("We couldn't find a book with that ISBN.");
    });
  });
});

describe("add from search", () => {
  const preview = { title: "Old Book", authors: ["Anne"], from: "GOOGLE_BOOKS" as const, ref: { source: "GOOGLE_BOOKS" as const, sourceId: "g1" } };

  describe("previewSearchResult", () => {
    it("opens a result for the signed-in user and counts as a lookup", async () => {
      service.previewSearchResult.mockResolvedValue(preview);
      await expect(previewSearchResult({ source: "GOOGLE_BOOKS", sourceId: "g1" })).resolves.toEqual({ preview });
      expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "ISBN_LOOKUP");
      expect(service.previewSearchResult).toHaveBeenCalledWith("user-1", { source: "GOOGLE_BOOKS", sourceId: "g1" });
    });

    it.each([
      ["nothing", undefined],
      ["an unknown source", { source: "AMAZON", sourceId: "x" }],
      ["an id with a slash", { source: "GOOGLE_BOOKS", sourceId: "a/b" }],
    ])("rejects %s without a lookup", async (_label, input) => {
      await expect(previewSearchResult(input)).resolves.toEqual({ error: "Choose a search result." });
      expect(consumeRateLimit).not.toHaveBeenCalled();
      expect(service.previewSearchResult).not.toHaveBeenCalled();
    });

    it("shows a domain error", async () => {
      service.previewSearchResult.mockRejectedValue(new NotFoundError("That book is no longer available."));
      await expect(previewSearchResult({ source: "GOOGLE_BOOKS", sourceId: "g1" })).resolves.toEqual({
        error: "That book is no longer available.",
      });
    });
  });

  describe("addSearchBook", () => {
    it("adds the picked record even when an ISBN is sent, never by the ISBN", async () => {
      service.addBookFromProvider.mockResolvedValue(added(ReadingStatus.TO_READ, true));
      const state = await addSearchBook(
        {},
        form({ source: "OPEN_LIBRARY", sourceId: "OL60695609M", isbn: "9780593972717", formats: "EBOOK", title: "Fake" }),
      );
      expect(state.message).toContain("to TBR");
      expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "ISBN_LOOKUP");
      expect(service.addBookFromProvider).toHaveBeenCalledWith(
        "user-1",
        { source: "OPEN_LIBRARY", sourceId: "OL60695609M" },
        expect.objectContaining({ formats: ["EBOOK"] }),
      );
      expect(service.addBookByIsbn).not.toHaveBeenCalled();
    });

    it("says when it replaced the reader's document", async () => {
      const documentId = "3f0c1c3e-6a55-4c0e-9f43-2d5a2a1f7b10";
      service.addBookFromProvider.mockResolvedValue({
        ...(added(ReadingStatus.FINISHED, false) as object),
        replaced: true,
      } as never);
      const state = await addSearchBook({}, form({ source: "OPEN_LIBRARY", sourceId: "OL1M", documentId }));
      expect(state.message).toBe("“The Hobbit” replaced your document, on Finished.");
      expect(service.addBookFromProvider).toHaveBeenCalledWith(
        "user-1",
        { source: "OPEN_LIBRARY", sourceId: "OL1M" },
        expect.objectContaining({ documentId }),
      );
    });

    it("adds a result without an ISBN by its provider record", async () => {
      service.addBookFromProvider.mockResolvedValue(added(ReadingStatus.WISHLIST, true));
      const state = await addSearchBook({}, form({ source: "GOOGLE_BOOKS", sourceId: "g1" }));
      expect(state.message).toContain("to Wishlist");
      expect(scheduled).toHaveLength(1);
      expect(service.addBookFromProvider).toHaveBeenCalledWith(
        "user-1",
        { source: "GOOGLE_BOOKS", sourceId: "g1" },
        expect.objectContaining({ formats: [] }),
      );
      expect(service.addBookByIsbn).not.toHaveBeenCalled();
    });

    it.each([
      ["no source", { sourceId: "g1" }],
      ["a bad id", { source: "GOOGLE_BOOKS", sourceId: "../x" }],
      ["a bad format", { source: "GOOGLE_BOOKS", sourceId: "g1", formats: "SCROLL" }],
    ])("rejects %s and keeps the choices", async (_label, fields) => {
      const state = await addSearchBook({}, form(fields));
      expect(state.error).toBeTruthy();
      expect(state.values).toBeDefined();
      expect(service.addBookFromProvider).not.toHaveBeenCalled();
      expect(service.addBookByIsbn).not.toHaveBeenCalled();
    });

    it("shows a domain error", async () => {
      service.addBookFromProvider.mockRejectedValue(new NotFoundError("That book is no longer available."));
      const state = await addSearchBook({}, form({ source: "GOOGLE_BOOKS", sourceId: "g1" }));
      expect(state.error).toBe("That book is no longer available.");
    });
  });
});

describe("loadShelf", () => {
  const page = { books: [], page: 2, pageCount: 3, pageSize: 30 as const, total: 70, firstIndex: 31 };

  it("loads the signed-in user's shelf with the parsed filters", async () => {
    service.listShelfPage.mockResolvedValue(page);
    const result = await loadShelf({ shelf: "finished", format: ["EBOOK", "KINDLE"], q: " dune ", page: "2", userId: "x" });
    expect(result).toEqual({ shelf: page });
    expect(service.listShelfPage).toHaveBeenCalledWith(
      "user-1",
      { status: ReadingStatus.FINISHED, owned: false, formats: ["EBOOK"], genres: [], tropes: [], lengths: [], languages: [], search: "dune", sort: "read-desc" },
      2,
      30,
    );
  });

  it("loads the year picked on Finished", async () => {
    service.listShelfPage.mockResolvedValue(page);
    await loadShelf({ shelf: "finished", year: "2025" });
    expect(service.listShelfPage).toHaveBeenCalledWith("user-1", expect.objectContaining({ year: 2025 }), 1, 30);
  });

  it("loads the lengths and languages picked", async () => {
    service.listShelfPage.mockResolvedValue(page);
    await loadShelf({ shelf: "tbr", length: "LONG", pages: "only", lang: ["pt", "none"] });
    expect(service.listShelfPage).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({ lengths: ["LONG"], onlyPages: true, languages: ["pt", "none"] }),
      1,
      30,
    );
  });

  it("loads the Owned shelf with no status and owned books only", async () => {
    service.listShelfPage.mockResolvedValue(page);
    await loadShelf({ shelf: "owned" });
    expect(service.listShelfPage).toHaveBeenCalledWith(
      "user-1",
      { status: undefined, owned: true, formats: [], genres: [], tropes: [], lengths: [], languages: [], search: "", sort: "acquired-desc" },
      1,
      30,
    );
  });

  it("falls back to TBR, page 1, for unknown values", async () => {
    service.listShelfPage.mockResolvedValue(page);
    await loadShelf({ shelf: "__proto__", page: "-4" });
    expect(service.listShelfPage).toHaveBeenCalledWith("user-1", { status: ReadingStatus.TO_READ, owned: false, formats: [], genres: [], tropes: [], lengths: [], languages: [], search: "", sort: "acquired-desc" }, 1, 30);
  });

  it.each([
    ["not an object", "shelf=tbr"],
    ["a value that isn't text", { shelf: 4 }],
    ["an oversized value", { q: "x".repeat(501) }],
    ["too many repeated values", { format: Array.from({ length: 11 }, () => "EBOOK") }],
  ])("rejects %s without loading", async (_name, params) => {
    await expect(loadShelf(params)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.listShelfPage).not.toHaveBeenCalled();
  });

  it.each([
    ["a phone with no choice", PHONE, undefined, {}, 10],
    ["a desktop with no choice", DESKTOP, undefined, {}, 30],
    ["a remembered choice over the device", PHONE, "50", {}, 50],
    ["the URL over the remembered choice", PHONE, "50", { per: "20" }, 20],
    ["the device when the cookie isn't a size offered", PHONE, "1000", {}, 10],
    ["the cookie when the URL's size isn't offered", DESKTOP, "20", { per: "999" }, 20],
  ])("uses %s", async (_name, userAgent, cookie, params, size) => {
    request.userAgent = userAgent;
    request.cookie = cookie;
    service.listShelfPage.mockResolvedValue(page);
    await loadShelf(params);
    expect(service.listShelfPage).toHaveBeenCalledWith("user-1", expect.anything(), 1, size);
  });

  it("needs a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(loadShelf({})).rejects.toThrow("redirect");
    expect(service.listShelfPage).not.toHaveBeenCalled();
  });
});

describe("rememberShelfPageSize", () => {
  it("remembers an offered size for a year", async () => {
    await expect(rememberShelfPageSize(20)).resolves.toEqual({});
    expect(request.set).toHaveBeenCalledWith(
      "shelfPerPage",
      "20",
      expect.objectContaining({ path: "/", maxAge: 31_536_000, sameSite: "lax", httpOnly: true }),
    );
  });

  it.each([15, 1000, "20; path=/x", null])("rejects %j without setting anything", async (size) => {
    await expect(rememberShelfPageSize(size)).resolves.toEqual({ error: "That request isn't valid." });
    expect(request.set).not.toHaveBeenCalled();
  });

  it("needs a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(rememberShelfPageSize(20)).rejects.toThrow("redirect");
    expect(request.set).not.toHaveBeenCalled();
  });
});

describe("rememberTopicScope", () => {
  it.each([
    [true, "mine"],
    [false, "all"],
  ])("remembers %j as %s for a year", async (onlyMine, value) => {
    await expect(rememberTopicScope(onlyMine)).resolves.toEqual({});
    expect(request.set).toHaveBeenCalledWith(
      "shelfTopics",
      value,
      expect.objectContaining({ path: "/", maxAge: 31_536_000, sameSite: "lax", httpOnly: true }),
    );
  });

  it.each(["all", 1, null])("rejects %j without setting anything", async (value) => {
    await expect(rememberTopicScope(value)).resolves.toEqual({ error: "That request isn't valid." });
    expect(request.set).not.toHaveBeenCalled();
  });

  it("needs a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(rememberTopicScope(true)).rejects.toThrow("redirect");
    expect(request.set).not.toHaveBeenCalled();
  });
});

describe("heartBook", () => {
  it("hearts the signed-in user's book", async () => {
    await expect(heartBook("ub-1", true)).resolves.toEqual({});
    expect(service.heartUserBook).toHaveBeenCalledWith("user-1", "ub-1", true);
  });

  it("rejects anything but a book and yes or no", async () => {
    await expect(heartBook("ub-1", "yes" as never)).resolves.toEqual({ error: "That request isn't valid." });
    await expect(heartBook("", true)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.heartUserBook).not.toHaveBeenCalled();
  });

  it("shows why a book can't be hearted", async () => {
    service.heartUserBook.mockRejectedValue(new NotFoundError("That book isn't on your Wishlist."));
    await expect(heartBook("ub-1", true)).resolves.toEqual({ error: "That book isn't on your Wishlist." });
  });
});

describe("unexpected errors", () => {
  const bug = new Error("database down");

  // Anything that isn't a DomainError is a bug, so every action lets it through to a 500.
  it.each([
    ["addBookByIsbn", "addBookByIsbn", () => addBookByIsbn({}, form({ isbn: "0441013597", formats: "EBOOK" }))],
    ["heartBook", "heartUserBook", () => heartBook("ub-1", true)],
    ["previewSearchResult", "previewSearchResult", () => previewSearchResult({ source: "GOOGLE_BOOKS", sourceId: "g1" })],
    ["addSearchBook", "addBookFromProvider", () => addSearchBook({}, form({ source: "OPEN_LIBRARY", sourceId: "OL1M" }))],
    ["changeBookStatus", "updateStatus", () => changeBookStatus("ub-1", "FINISHED")],
    ["changeBookFormats", "updateFormats", () => changeBookFormats("ub-1", ["EBOOK"])],
    ["editBook", "editUserBook", () => editBook("ub-1", form({}))],
    ["moveBookWithDates", "moveUserBook", () => moveBookWithDates("ub-1", ReadingStatus.READING, form({}))],
    ["removeBook", "removeUserBook", () => removeBook("ub-1")],
    ["removeBooks", "removeUserBooks", () => removeBooks(["ub-1"])],
  ] as const)("%s rethrows them", async (_name, method, run) => {
    service[method].mockRejectedValue(bug);
    await expect(run()).rejects.toBe(bug);
  });
});

describe("adding a book that's already in the library", () => {
  it("says so for a search result, naming its list", async () => {
    service.addBookFromProvider.mockResolvedValue(added(ReadingStatus.FINISHED, false));
    const state = await addSearchBook({}, form({ source: "OPEN_LIBRARY", sourceId: "OL1M", formats: "EBOOK" }));
    expect(state.message).toBe("“The Hobbit” is already in your library, on Finished. Any new formats were added.");
  });

  it("says so for an ISBN", async () => {
    service.addBookByIsbn.mockResolvedValue(added(ReadingStatus.READING, false));
    const state = await addBookByIsbn({}, form({ isbn: "0441013597" }));
    expect(state.message).toBe("“The Hobbit” is already in your library, on Reading. Any new formats were added.");
  });
});

describe("editBookReads", () => {
  it("saves every read's dates for the signed-in user", async () => {
    service.editReadDates.mockResolvedValue({} as never);
    const data = form({ read1Id: "r1", read1StartedYear: "2024", read1StartedMonth: "03", read2Id: "r2", read2EndedYear: "2019" });
    await expect(editBookReads("ub-1", data)).resolves.toEqual({});
    expect(service.editReadDates).toHaveBeenCalledWith("user-1", "ub-1", [
      { id: "r1", dates: { started: { date: new Date("2024-03-01T00:00:00Z"), precision: "MONTH" }, ended: undefined } },
      { id: "r2", dates: { started: undefined, ended: { date: new Date("2019-01-01T00:00:00Z"), precision: "YEAR" } } },
    ]);
  });

  it("says what's wrong with a date, without calling the service", async () => {
    const data = form({ read1Id: "r1", read1StartedDay: "31", read1StartedMonth: "02", read1StartedYear: "2024" });
    await expect(editBookReads("ub-1", data)).resolves.toEqual({ error: "Read 1, start date: that day isn't in that month." });
    expect(service.editReadDates).not.toHaveBeenCalled();
  });

  it("sends an added read without an id, and skips one left empty", async () => {
    service.editReadDates.mockResolvedValue({} as never);
    await editBookReads("ub-1", form({ read1Id: "r1", read2EndedYear: "2015", read3StartedYear: "" }));
    expect(service.editReadDates).toHaveBeenCalledWith("user-1", "ub-1", [
      { id: "r1", dates: { started: undefined, ended: undefined } },
      { dates: { started: undefined, ended: { date: new Date("2015-01-01T00:00:00Z"), precision: "YEAR" } } },
    ]);
  });

  it("sends a deleted read without checking its dates", async () => {
    service.editReadDates.mockResolvedValue({} as never);
    await editBookReads("ub-1", form({ read1Id: "r1", read1Delete: "1", read1StartedMonth: "13", read1StartedYear: "2024" }));
    expect(service.editReadDates).toHaveBeenCalledWith("user-1", "ub-1", [{ id: "r1", dates: {}, remove: true }]);
  });

  it("rejects a start after the end", async () => {
    const data = form({ read1Id: "r1", read1StartedYear: "2025", read1EndedYear: "2024" });
    await expect(editBookReads("ub-1", data)).resolves.toEqual({ error: "Read 1: the start date can't be after the end date." });
  });

  it("rejects a missing book id", async () => {
    await expect(editBookReads("", form({}))).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.editReadDates).not.toHaveBeenCalled();
  });

  it("shows the service's message for a read that isn't this book's", async () => {
    service.editReadDates.mockRejectedValue(new NotFoundError("That read isn't on this book any more. Reload the page."));
    await expect(editBookReads("ub-1", form({ read1Id: "someone-elses" }))).resolves.toEqual({
      error: "That read isn't on this book any more. Reload the page.",
    });
  });
});
