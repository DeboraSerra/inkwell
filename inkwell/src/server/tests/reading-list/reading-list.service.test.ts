import { beforeEach, expect, it, vi } from "vitest";
import { listReadsFinished } from "@/server/reading-list/reading-list.model";
import { getReadingList } from "@/server/reading-list/reading-list.service";

vi.mock("@/server/reading-list/reading-list.model");

type Row = Awaited<ReturnType<typeof listReadsFinished>>[number];
const read = (id: string, started: string | null, ended: string, endedAtPrecision: Row["endedAtPrecision"] = "DAY", authors: string[] = []): Row => ({
  id,
  startedAt: started ? new Date(started) : null,
  startedAtPrecision: "DAY",
  endedAt: new Date(ended),
  endedAtPrecision,
  review: null,
  userBook: { id: `book-${id}`, authors, formats: ["EBOOK"], book: { title: id, authors: ["Catalog"] } },
});

beforeEach(() => vi.resetAllMocks());

it("lists the year's reads as they were finished, those with less of a date after", async () => {
  vi.mocked(listReadsFinished).mockResolvedValue([
    read("year", null, "2026-01-01", "YEAR"),
    read("month", null, "2026-01-01", "MONTH"),
    read("late", "2026-02-01", "2026-02-03"),
    read("early", "2025-12-28", "2026-01-04"),
  ]);
  const list = await getReadingList("user-1", 2026);
  expect(list.map(({ id, started, finished }) => [id, started, finished])).toEqual([
    ["early", "28 Dec 25", "4 Jan"],
    ["month", null, "Jan"],
    ["late", "1 Feb", "3 Feb"],
    ["year", null, "2026"],
  ]);
  expect(listReadsFinished).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
});

it("has a line for a reread, the reader's authors first, and one date for a one-day read", async () => {
  const again = { ...read("r2", "2026-05-01", "2026-05-01", "DAY", ["Mine"]), review: { rating: 7, formatsRead: ["AUDIO" as const] }, userBook: { id: "book-r1", authors: ["Mine"], formats: ["PHYSICAL" as const, "AUDIO" as const], book: { title: "Emma", authors: ["Catalog"] } } };
  vi.mocked(listReadsFinished).mockResolvedValue([read("r1", null, "2026-01-02"), again]);
  const list = await getReadingList("user-1", 2026);
  expect(list.map(({ bookId, authors }) => [bookId, authors])).toEqual([["book-r1", ["Catalog"]], ["book-r1", ["Mine"]]]);
  expect(list.map(({ formats }) => formats)).toEqual([["EBOOK"], ["AUDIO"]]);
  expect(list.map(({ rating }) => rating)).toEqual([null, 7]);
  expect(list[1]).toMatchObject({ started: null, finished: "1 May" });
});
