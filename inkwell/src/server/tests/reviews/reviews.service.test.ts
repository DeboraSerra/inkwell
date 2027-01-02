import { beforeEach, expect, it, vi } from "vitest";
import { NotFoundError } from "@/server/errors";
import { listReadsFinished } from "@/server/reading-list/reading-list.model";
import { findFinishedRead, listReviewedReads, saveRatings as storeRatings, saveText as storeText } from "@/server/reviews/review.model";
import { findReviewYear, getReviews, listReviewPages, saveRatings, saveText } from "@/server/reviews/reviews.service";

vi.mock("@/server/reading-list/reading-list.model");
vi.mock("@/server/reviews/review.model");

type Row = Awaited<ReturnType<typeof listReviewedReads>>[number];
const at = new Date("2026-01-01");
const CATALOG = { title: "Emma", authors: ["Jane Austen"], coverUrl: "https://a/catalog.jpg", pageCount: 400, publishedYear: 1815, genres: [{ source: "AI" as const, createdAt: at, genre: { name: "Romance" } }] };
const OWN = { authors: [], coverUrl: null, pageCount: null, audioMinutes: null, formats: ["EBOOK" as const], genreEdited: false, genre: null };
const read = (id: string, dates: Partial<Row> = {}, own: Partial<Row["userBook"]> = {}): Row => ({
  id,
  startedAt: new Date("2026-03-03"),
  startedAtPrecision: "DAY",
  endedAt: new Date("2026-03-14"),
  endedAtPrecision: "DAY",
  review: null,
  ...dates,
  userBook: { ...OWN, book: CATALOG, ...own },
});

beforeEach(() => vi.resetAllMocks());

it("has a page for each read finished in the year, as they were finished, a reread too", async () => {
  const finished = (id: string, ended: string) => ({
    id, startedAt: null, startedAtPrecision: "DAY" as const, endedAt: new Date(ended), endedAtPrecision: "DAY" as const, review: null,
    userBook: { id: "b", authors: [], formats: [], book: { title: "Emma", authors: [] } },
  });
  vi.mocked(listReadsFinished).mockResolvedValue([finished("again", "2026-09-01"), finished("first", "2026-01-04")]);
  await expect(listReviewPages("user-1", 2026)).resolves.toEqual([{ id: "first", title: "Emma" }, { id: "again", title: "Emma" }]);
  expect(listReadsFinished).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
});

it("has the catalog's details, and the reader's own over them", async () => {
  vi.mocked(listReviewedReads).mockResolvedValue([
    read("catalog"),
    read("own", {}, { authors: ["J. Austen"], coverUrl: "https://a/own.jpg", pageCount: 380, genreEdited: true, genre: { name: "Classics" } }),
  ]);
  const [catalog, own] = await getReviews("user-1", ["catalog", "own"], 2026);
  expect(listReviewedReads).toHaveBeenCalledWith("user-1", ["catalog", "own"]);
  expect(catalog).toEqual({ id: "catalog", title: "Emma", authors: ["Jane Austen"], coverUrl: "https://a/catalog.jpg", genre: "Romance", publishedYear: 1815, length: "400 pages", formats: ["EBOOK"], started: "3 Mar", finished: "14 Mar", rating: null, spice: null, text: null });
  expect(own).toMatchObject({ authors: ["J. Austen"], coverUrl: "https://a/own.jpg", genre: "Classics", length: "380 pages" });
});

it("has each read's own dates, as far as they're known, and leaves out what isn't", async () => {
  const bare = { ...CATALOG, authors: [], coverUrl: null, pageCount: null, publishedYear: null, genres: [] };
  vi.mocked(listReviewedReads).mockResolvedValue([
    read("earlier", { startedAt: new Date("2025-12-28") }),
    read("month", { startedAt: null, endedAt: new Date("2026-05-01"), endedAtPrecision: "MONTH" }),
    read("year", { startedAt: null, endedAt: at, endedAtPrecision: "YEAR" }, { book: bare }),
  ]);
  const reviews = await getReviews("user-1", ["earlier", "month", "year"], 2026);
  expect(reviews.map(({ started, finished }) => [started, finished])).toEqual([["28 Dec 25", "14 Mar"], [null, "May"], [null, "2026"]]);
  expect(reviews[2]).toMatchObject({ authors: [], coverUrl: null, genre: null, publishedYear: null, length: null });
});

it("knows which year has a read's review", async () => {
  vi.mocked(findFinishedRead).mockResolvedValueOnce({ endedAt: new Date("2025-12-31") }).mockResolvedValueOnce({ endedAt: null }).mockResolvedValueOnce(null);
  await expect(findReviewYear("user-1", "r1")).resolves.toBe(2025);
  await expect(findReviewYear("user-1", "undated")).resolves.toBeNull();
  await expect(findReviewYear("user-1", "another reader's")).resolves.toBeNull();
  expect(findFinishedRead).toHaveBeenCalledWith("user-1", "r1");
});

it("has the ratings given, with no spice told from one not given", async () => {
  vi.mocked(listReviewedReads).mockResolvedValue([read("both", { review: { rating: 7, spice: 0, formatsRead: [], body: null } }), read("one", { review: { rating: 2, spice: null, formatsRead: [], body: null } })]);
  expect((await getReviews("user-1", ["both", "one"], 2026)).map(({ rating, spice }) => [rating, spice])).toEqual([[7, 0], [2, null]]);
});

it("saves the ratings of this reader's finished reads only", async () => {
  vi.mocked(findFinishedRead).mockResolvedValueOnce({ endedAt: null }).mockResolvedValueOnce(null);
  await saveRatings("user-1", "r1", { rating: 9, spice: null, formatsRead: [] });
  expect(findFinishedRead).toHaveBeenCalledWith("user-1", "r1");
  expect(storeRatings).toHaveBeenCalledWith("r1", { rating: 9, spice: null, formatsRead: [] });
  await expect(saveRatings("user-1", "another reader's", { rating: 9, spice: null, formatsRead: [] })).rejects.toThrow(NotFoundError);
  expect(storeRatings).toHaveBeenCalledTimes(1);
});

it("has the format read, and the length of an audiobook that was heard", async () => {
  const both = { formats: ["EBOOK" as const, "AUDIO" as const], audioMinutes: 750 };
  vi.mocked(listReviewedReads).mockResolvedValue([read("heard", { review: { rating: null, spice: null, formatsRead: ["AUDIO"], body: null } }, both), read("unknown", {}, both)]);
  const reviews = await getReviews("user-1", ["heard", "unknown"], 2026);
  expect(reviews.map(({ formats, length }) => [formats, length])).toEqual([[["AUDIO"], "12 h 30 min"], [[], "400 pages"]]);
});

const TEXT = { type: "doc" as const, content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: "Lovely." }] }] };

it("has what was written, and nothing for what can't be read", async () => {
  const ratings = { rating: null, spice: null, formatsRead: [] };
  vi.mocked(listReviewedReads).mockResolvedValue([read("written", { review: { ...ratings, body: TEXT } }), read("odd", { review: { ...ratings, body: { type: "html" } } })]);
  expect((await getReviews("user-1", ["written", "odd"], 2026)).map(({ text }) => text)).toEqual([TEXT, null]);
});

it("saves what's written of this reader's finished reads only", async () => {
  vi.mocked(findFinishedRead).mockResolvedValueOnce({ endedAt: null }).mockResolvedValueOnce(null);
  await saveText("user-1", "r1", TEXT);
  expect(findFinishedRead).toHaveBeenCalledWith("user-1", "r1");
  expect(storeText).toHaveBeenCalledWith("r1", TEXT);
  await expect(saveText("user-1", "another reader's", TEXT)).rejects.toThrow(NotFoundError);
  expect(storeText).toHaveBeenCalledTimes(1);
});
