import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { findUserById } from "@/server/auth/user.model";
import { NotFoundError, ValidationError } from "@/server/errors";
import { ClosedYearError } from "@/server/notebook/notebook.rules";
import { SERIES_PER_YEAR } from "@/server/series/series.rules";
import { findUserBooks, listLibraryCovers } from "@/server/library/library.model";
import { addSeries, bringUnfinished, chooseBooks, countUnfinished, editSeries, getTrackedSeries, listLibrary, removeSeries } from "@/server/series/series.service";
import * as model from "@/server/series/tracked-series.model";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/library/library.model");
vi.mock("@/server/series/tracked-series.model");
vi.mock("@/server/stats/stats.service");

const inSquare = (square: number, title: string) => ({
  square,
  userBook: { id: `book-${square}`, status: "FINISHED" as const, book: { title }, readThroughs: [{ id: `read-${square}`, endedAt: new Date("2026-02-01") }] },
});
const row = (id: string, name: string, position: number, bookCount = 7, books: ReturnType<typeof inSquare>[] = []) => ({ id, name, bookCount, position, books });
const potter = row("s1", "Harry Potter", 1, 7, [inSquare(1, "The Philosopher's Stone"), inSquare(3, "The Prisoner of Azkaban"), inSquare(5, "The Order of the Phoenix")]);
const maas = row("s2", "Sarah J. Maas", 4, 10);
const details = { name: "Bridgerton", bookCount: 9 };
const bridgerton = { ...details, books: [] };

afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.setSystemTime("2026-06-15");
  vi.mocked(getJournalYears).mockResolvedValue([2025, 2026]);
  vi.mocked(model.listTrackedSeries).mockResolvedValue([potter, maas]);
});

it("lists a year's series without their places", async () => {
  expect(await getTrackedSeries("user-1", 2026)).toEqual([
    {
      id: "s1",
      name: "Harry Potter",
      bookCount: 7,
      books: [
        { id: "book-1", title: "The Philosopher's Stone", square: 1, paint: "now", isInk: true, note: "Finished in 2026", readId: expect.stringMatching(/^read-/) },
        expect.objectContaining({ square: 3 }),
        expect.objectContaining({ square: 5 }),
      ],
    },
    { id: "s2", name: "Sarah J. Maas", bookCount: 10, books: [] },
  ]);
  expect(model.listTrackedSeries).toHaveBeenCalledWith("user-1", 2026, undefined);
});

describe("addSeries", () => {
  it("puts it at the end, and says which page that is", async () => {
    vi.mocked(model.createTrackedSeries).mockResolvedValue({ id: "new" });
    const full = Array.from({ length: 7 }, (_, index) => row(`f${index}`, `Series ${index}`, index));
    vi.mocked(model.listTrackedSeries).mockResolvedValueOnce([potter, maas]).mockResolvedValue([...full, row("new", "Bridgerton", 9)]);
    expect(await addSeries("user-1", 2026, bridgerton, false)).toBe(2);
    expect(model.createTrackedSeries).toHaveBeenCalledWith("user-1", { ...details, year: 2026, position: 5 }, "tx");
    // More fit on a page of a wider notebook.
    vi.mocked(model.listTrackedSeries).mockResolvedValueOnce([potter, maas]);
    expect(await addSeries("user-1", 2026, bridgerton, true)).toBe(1);
  });

  it("refuses a year with no journal, a name already there and one too many", async () => {
    await expect(addSeries("user-1", 1990, bridgerton, true)).rejects.toThrow(NotFoundError);
    await expect(addSeries("user-1", 2026, { ...bridgerton, name: "sarah j maas" }, true)).rejects.toThrow("Sarah J. Maas is already on this year's list.");
    vi.mocked(model.listTrackedSeries).mockResolvedValue(Array.from({ length: SERIES_PER_YEAR }, (_, index) => row(`${index}`, `Series ${index}`, index)));
    await expect(addSeries("user-1", 2026, bridgerton, true)).rejects.toThrow(ValidationError);
    expect(model.createTrackedSeries).not.toHaveBeenCalled();
  });

  it("adds the books chosen for it with it, only this reader's", async () => {
    const books = [{ square: 1, bookId: "a" }, { square: 2, bookId: "b" }];
    vi.mocked(model.createTrackedSeries).mockResolvedValue({ id: "s2" });
    vi.mocked(findUserBooks).mockResolvedValueOnce([{ id: "a" }, { id: "b" }] as never).mockResolvedValue([{ id: "a" }] as never);
    await addSeries("user-1", 2026, { ...bridgerton, books }, true);
    expect(findUserBooks).toHaveBeenCalledWith("user-1", ["a", "b"], "tx");
    expect(model.replaceSeriesBooks).toHaveBeenCalledExactlyOnceWith("user-1", "s2", books, "tx");
    await expect(addSeries("user-1", 2026, { ...bridgerton, books }, true)).rejects.toThrow(ValidationError);
    expect(model.createTrackedSeries).toHaveBeenCalledTimes(1);
  });
});

describe("editSeries", () => {
  it("changes this reader's, which can keep its name", async () => {
    vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2026, bookCount: 7 });
    expect(await editSeries("user-1", "s1", { name: "harry potter", bookCount: 8 }, true)).toBe(1);
    expect(model.listTrackedSeries).toHaveBeenCalledWith("user-1", 2026);
    expect(model.updateTrackedSeries).toHaveBeenCalledWith("user-1", "s1", { name: "harry potter", bookCount: 8 }, "tx");
    expect(model.lockTrackedSeries).toHaveBeenCalledWith("user-1", "s1", "tx");
  });

  it("refuses another's name, and a series that's gone or another reader's", async () => {
    vi.mocked(model.findTrackedSeries).mockResolvedValueOnce({ year: 2026, bookCount: 7 }).mockResolvedValue(null);
    await expect(editSeries("user-1", "s1", { ...details, name: "Sarah J. Maas" }, true)).rejects.toThrow(ValidationError);
    await expect(editSeries("user-1", "other", details, true)).rejects.toThrow(NotFoundError);
    expect(model.updateTrackedSeries).not.toHaveBeenCalled();
  });
});

describe("fewer squares than books", () => {
  it("are refused, saying which books would go", async () => {
    vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2026, bookCount: 7 });
    await expect(editSeries("user-1", "s1", { name: "Harry Potter", bookCount: 4 }, true)).rejects.toThrow("The Order of the Phoenix would lose its square.");
    await expect(editSeries("user-1", "s1", { name: "Harry Potter", bookCount: 2 }, true)).rejects.toThrow("The Prisoner of Azkaban and 1 more would lose their squares.");
    expect(model.updateTrackedSeries).not.toHaveBeenCalled();
    await editSeries("user-1", "s1", { name: "Harry Potter", bookCount: 5 }, true);
    expect(model.updateTrackedSeries).toHaveBeenCalled();
  });
});

describe("chooseBooks", () => {
  const choices = [{ square: 1, bookId: "a" }, { square: 8, bookId: "b" }];
  beforeEach(() => {
    vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2026, bookCount: 7 });
    vi.mocked(findUserBooks).mockResolvedValue([{ id: "a" }, { id: "b" }] as never);
  });

  it("fills the squares, and adds the ones that are missing", async () => {
    expect(await chooseBooks("user-1", "s1", choices, true)).toBe(1);
    expect(findUserBooks).toHaveBeenCalledWith("user-1", ["a", "b"], "tx");
    expect(model.replaceSeriesBooks).toHaveBeenCalledWith("user-1", "s1", choices, "tx");
    expect(model.updateBookCount).toHaveBeenCalledWith("user-1", "s1", 8, "tx");
  });

  it("never takes squares away", async () => {
    vi.mocked(findUserBooks).mockResolvedValue([]);
    await chooseBooks("user-1", "s1", [], true);
    expect(model.replaceSeriesBooks).toHaveBeenCalledWith("user-1", "s1", [], "tx");
    expect(model.updateBookCount).not.toHaveBeenCalled();
  });

  it("refuses a book that isn't in the reader's library, and another reader's series", async () => {
    vi.mocked(findUserBooks).mockResolvedValue([{ id: "a" }] as never);
    await expect(chooseBooks("user-1", "s1", choices, true)).rejects.toThrow(ValidationError);
    vi.mocked(model.findTrackedSeries).mockResolvedValue(null);
    await expect(chooseBooks("user-1", "s1", choices, true)).rejects.toThrow(NotFoundError);
    expect(model.replaceSeriesBooks).not.toHaveBeenCalled();
  });
});

it("lists the library with the reader's own authors and cover first", async () => {
  const book = { title: "Dune", authors: ["F. Herbert"], coverUrl: "catalog" };
  vi.mocked(listLibraryCovers).mockResolvedValue([
    { id: "a", authors: [], coverUrl: null, book },
    { id: "b", authors: ["Frank Herbert"], coverUrl: "mine", book },
  ]);
  expect(await listLibrary("user-1")).toEqual([
    { id: "a", title: "Dune", authors: ["F. Herbert"], coverUrl: "catalog" },
    { id: "b", title: "Dune", authors: ["Frank Herbert"], coverUrl: "mine" },
  ]);
});

it("says when the series to remove isn't there", async () => {
  vi.mocked(model.deleteTrackedSeries).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await expect(removeSeries("user-1", "s1")).resolves.toBeUndefined();
  await expect(removeSeries("user-1", "s1")).rejects.toThrow(NotFoundError);
});

describe("last year's unfinished series", () => {
  const done = row("s3", "Dune", 2, 1, [inSquare(1, "Dune")]);
  let created = 0;
  beforeEach(() => {
    created = 0;
    vi.mocked(getJournalYears).mockResolvedValue([2026, 2027]);
    vi.mocked(model.createTrackedSeries).mockImplementation((async () => ({ id: `new-${++created}` })) as never);
  });
  const years = (before: (typeof potter)[], there: (typeof potter)[] = []) =>
    vi.mocked(model.listTrackedSeries).mockImplementation((async (_userId: string, year: number) => (year === 2026 ? before : there)) as never);

  it("come over with their books, in order, and finished ones stay behind", async () => {
    years([potter, done, maas]);
    expect(await countUnfinished("user-1", 2027)).toBe(2);
    expect(await bringUnfinished("user-1", 2027)).toBe(2);
    expect(vi.mocked(model.createTrackedSeries).mock.calls).toEqual([
      ["user-1", { name: "Harry Potter", bookCount: 7, year: 2027, position: 1 }, "tx"],
      ["user-1", { name: "Sarah J. Maas", bookCount: 10, year: 2027, position: 2 }, "tx"],
    ]);
    expect(model.replaceSeriesBooks).toHaveBeenCalledWith("user-1", "new-1", [1, 3, 5].map((square) => ({ square, bookId: `book-${square}` })), "tx");
    expect(model.replaceSeriesBooks).toHaveBeenCalledWith("user-1", "new-2", [], "tx");
  });

  it("aren't brought twice, and what's there is left alone", async () => {
    years([potter, maas], [row("n1", "harry potter", 3, 2)]);
    expect(await bringUnfinished("user-1", 2027)).toBe(1);
    expect(model.createTrackedSeries).toHaveBeenCalledExactlyOnceWith("user-1", { name: "Sarah J. Maas", bookCount: 10, year: 2027, position: 4 }, "tx");
    // Two presses wait for each other before the list is read.
    const [lock] = vi.mocked(model.lockSeriesLists).mock.invocationCallOrder;
    expect(lock).toBeLessThan(vi.mocked(model.listTrackedSeries).mock.invocationCallOrder[0]);
    vi.mocked(model.createTrackedSeries).mockClear();
    years([potter, maas], [potter, maas]);
    expect(await bringUnfinished("user-1", 2027)).toBe(0);
    expect(model.createTrackedSeries).not.toHaveBeenCalled();
  });

  it("are none with nothing the year before, and never more than a year can have", async () => {
    years([]);
    expect(await countUnfinished("user-1", 2027)).toBe(0);
    expect(await bringUnfinished("user-1", 2027)).toBe(0);
    years([potter, maas], Array.from({ length: SERIES_PER_YEAR - 1 }, (_, index) => row(`${index}`, `Series ${index}`, index)));
    expect(await bringUnfinished("user-1", 2027)).toBe(1);
  });

  it("need a journal for the year", async () => {
    await expect(bringUnfinished("user-1", 2030)).rejects.toThrow(NotFoundError);
    expect(model.createTrackedSeries).not.toHaveBeenCalled();
  });
});

it("only shows the series of a year that's over", async () => {
  vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2025, bookCount: 7 });
  await expect(addSeries("user-1", 2025, bridgerton, true)).rejects.toThrow(ClosedYearError);
  await expect(bringUnfinished("user-1", 2025)).rejects.toThrow(ClosedYearError);
  await expect(editSeries("user-1", "s1", details, true)).rejects.toThrow(ClosedYearError);
  await expect(chooseBooks("user-1", "s1", [], true)).rejects.toThrow(ClosedYearError);
  await expect(removeSeries("user-1", "s1")).rejects.toThrow(ClosedYearError);
  for (const change of [model.createTrackedSeries, model.updateTrackedSeries, model.replaceSeriesBooks, model.deleteTrackedSeries]) expect(change).not.toHaveBeenCalled();
});

it("closes a year when it's over for the reader, ahead of or behind UTC", async () => {
  vi.mocked(model.deleteTrackedSeries).mockResolvedValue(true as never);
  vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2026 } as never);
  vi.setSystemTime("2026-12-31T23:30:00Z");
  vi.mocked(findUserById).mockResolvedValue({ timeZone: "Europe/Berlin" } as never);
  await expect(removeSeries("user-1", "s1")).rejects.toThrow(ClosedYearError);
  vi.setSystemTime("2027-01-01T01:00:00Z");
  vi.mocked(findUserById).mockResolvedValue({ timeZone: "America/Sao_Paulo" } as never);
  await expect(removeSeries("user-1", "s1")).resolves.toBeUndefined();
});
