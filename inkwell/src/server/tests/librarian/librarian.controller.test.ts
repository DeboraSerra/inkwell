import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import { pickAnyBook, pickByAnswers } from "@/server/librarian/librarian.controller";
import * as librarianService from "@/server/librarian/librarian.service";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/librarian/librarian.service");
const service = vi.mocked(librarianService);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  service.pickAnyBook.mockResolvedValue({});
  service.pickByAnswers.mockResolvedValue({});
});

describe("pickAnyBook", () => {
  it("picks for the signed-in reader", async () => {
    await expect(pickAnyBook(["a"])).resolves.toEqual({});
    expect(service.pickAnyBook).toHaveBeenCalledWith("user-1", ["a"]);
  });

  it.each([undefined, "a", [1], [""], ["x".repeat(65)], Array.from({ length: 5001 }, () => "a")])(
    "refuses a bad list (%#)",
    async (picked) => {
      expect((await pickAnyBook(picked)).error).toBeTruthy();
      expect(service.pickAnyBook).not.toHaveBeenCalled();
    },
  );

  it("says when the book was just removed, and lets a bug through", async () => {
    service.pickAnyBook.mockRejectedValueOnce(new NotFoundError("Book not found"));
    expect((await pickAnyBook([])).error).toContain("Pick again");
    service.pickAnyBook.mockRejectedValueOnce(new Error("bug"));
    await expect(pickAnyBook([])).rejects.toThrow("bug");
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(pickAnyBook([])).rejects.toThrow("redirect");
  });
});

describe("pickByAnswers", () => {
  const answers = { mood: "COZY", genre: "Romance", trope: "First Love", length: "FAST", format: "EBOOK", series: "SERIES" };

  it("picks for the signed-in reader, with any answer skipped", async () => {
    await pickByAnswers(answers, ["a"]);
    expect(service.pickByAnswers).toHaveBeenCalledWith("user-1", answers, ["a"]);
    await expect(pickByAnswers({ mood: undefined }, [])).resolves.toEqual({});
  });

  it.each([
    [undefined, []],
    [{ mood: "HAPPY" }, []],
    [{ genre: "" }, []],
    [{ trope: "x".repeat(101) }, []],
    [{ length: "toString" }, []],
    [{ format: "PAPYRUS" }, []],
    [{ series: 1 }, []],
    [{ userId: "user-2" }, []],
    [{}, "a"],
  ])("refuses a bad request (%#)", async (given, picked) => {
    expect((await pickByAnswers(given, picked)).error).toBeTruthy();
    expect(service.pickByAnswers).not.toHaveBeenCalled();
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(pickByAnswers({}, [])).rejects.toThrow("redirect");
  });
});
