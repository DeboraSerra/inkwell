import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError, ValidationError } from "@/server/errors";
import { loadDiceBooks, pickAnyBook, pickByAnswers, rollDice } from "@/server/librarian/librarian.controller";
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
    await expect(pickAnyBook(["a"], true)).resolves.toEqual({});
    expect(service.pickAnyBook).toHaveBeenCalledWith("user-1", ["a"], true);
  });

  it.each([undefined, "a", [1], [""], ["x".repeat(65)], Array.from({ length: 5001 }, () => "a")])(
    "refuses a bad list (%#)",
    async (picked) => {
      expect((await pickAnyBook(picked, false)).error).toBeTruthy();
      expect(service.pickAnyBook).not.toHaveBeenCalled();
    },
  );

  it("says when the book was just removed, and lets a bug through", async () => {
    service.pickAnyBook.mockRejectedValueOnce(new NotFoundError("Book not found"));
    expect((await pickAnyBook([], false)).error).toContain("Pick again");
    service.pickAnyBook.mockRejectedValueOnce(new Error("bug"));
    await expect(pickAnyBook([], false)).rejects.toThrow("bug");
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(pickAnyBook([], false)).rejects.toThrow("redirect");
  });
});

describe("pickByAnswers", () => {
  const answers = { mood: "COZY", genre: "Romance", trope: "First Love", length: "FAST", format: "EBOOK", series: "SERIES" };

  it("picks for the signed-in reader, with any answer skipped", async () => {
    await pickByAnswers(answers, ["a"], true);
    expect(service.pickByAnswers).toHaveBeenCalledWith("user-1", answers, ["a"], true);
    await expect(pickByAnswers({ mood: undefined }, [], false)).resolves.toEqual({});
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
    expect((await pickByAnswers(given, picked, false)).error).toBeTruthy();
    expect(service.pickByAnswers).not.toHaveBeenCalled();
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(pickByAnswers({}, [], false)).rejects.toThrow("redirect");
  });
});

it.each([undefined, "true", 1])("refuses a switch that isn't on or off (%#)", async (forChallenges) => {
  expect((await pickAnyBook([], forChallenges)).error).toBeTruthy();
  expect((await pickByAnswers({}, [], forChallenges)).error).toBeTruthy();
  expect(service.pickAnyBook).not.toHaveBeenCalled();
  expect(service.pickByAnswers).not.toHaveBeenCalled();
});

describe("the dice", () => {
  it("loads the signed-in reader's TBR", async () => {
    service.listDiceBooks.mockResolvedValue([]);
    await expect(loadDiceBooks()).resolves.toEqual({ books: [] });
    expect(service.listDiceBooks).toHaveBeenCalledWith("user-1");
  });

  it("rolls for the signed-in reader", async () => {
    service.rollDice.mockResolvedValue({ rolls: [2] });
    await expect(rollDice(["a", "b"])).resolves.toEqual({ rolls: [2] });
    expect(service.rollDice).toHaveBeenCalledWith("user-1", ["a", "b"]);
  });

  it.each([
    [["a"]],
    [["a", "a"]],
    [["a", ""]],
    [Array.from({ length: 21 }, (_, i) => `book-${i}`)],
    ["a, b"],
    [undefined],
  ])("refuses a bad roll (%#)", async (books) => {
    expect((await rollDice(books)).error).toBeTruthy();
    expect(service.rollDice).not.toHaveBeenCalled();
  });

  it("says when a book left the TBR", async () => {
    service.rollDice.mockRejectedValue(new ValidationError("Choose the books again."));
    await expect(rollDice(["a", "b"])).resolves.toEqual({ error: "Choose the books again." });
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(loadDiceBooks()).rejects.toThrow("redirect");
    await expect(rollDice(["a", "b"])).rejects.toThrow("redirect");
  });
});
