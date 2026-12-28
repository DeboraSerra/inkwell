import { beforeEach, describe, expect, it, vi } from "vitest";
import * as model from "@/server/challenges/challenge.model";
import { changeLook, getChallenges, getStartedCards, getTropeGenres, removeChallenge, startChallenge, suggestBooks } from "@/server/challenges/challenge.service";
import { NotFoundError, ValidationError } from "@/server/errors";
import { listTopics } from "@/server/books/book.service";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/stats/stats.service");
vi.mock("@/server/books/book.service");

const topic = (name: string) => ({ source: "AI" as const, createdAt: new Date("2026-01-01"), name });
const own = { genreEdited: false, genre: null as { name: string } | null, tropeEdited: false, trope: null as { name: string } | null };
const catalog = (genre?: string, trope?: string) => ({
  genres: genre ? [{ ...topic(genre), genre: { name: genre } }] : [],
  tropes: trope ? [{ ...topic(trope), trope: { name: trope } }] : [],
});
const read = (id: string, title: string, genre?: string, trope?: string) => ({
  id,
  userBook: { id: `book-${id}`, coverUrl: null as string | null, ...own, book: { title, coverUrl: "https://covers.test/catalog", ...catalog(genre, trope) } },
});
const square = (place: number, asks: string) => ({ place, asks });
const alphabet = { id: "c1", year: 2026, kind: "ALPHABET" as const, look: "TITLES" as const, genre: "", squares: [square(3, "C"), square(4, "D"), square(5, "E")] };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getJournalYears).mockResolvedValue([2025, 2026]);
  vi.mocked(model.listChallenges).mockResolvedValue([alphabet]);
  vi.mocked(model.findChallenge).mockResolvedValue(alphabet);
  vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dune"), read("r2", "Dracula"), read("r3", "Emma")]);
});

it("fills a year's challenges with its finished reads, and counts them", async () => {
  const [challenge] = await getChallenges("user-1", 2026);
  expect(challenge.filled).toBe(2);
  expect(challenge.squares.map((one) => one.read?.title)).toEqual([undefined, "Dune", "Emma"]);
  expect(model.listFinishedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
});

it("shows the reader's own cover before the catalog's", async () => {
  const emma = read("r3", "Emma");
  emma.userBook.coverUrl = "https://covers.test/own";
  vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dune"), emma]);
  const [{ look, squares }] = await getChallenges("user-1", 2026);
  expect(look).toBe("TITLES");
  expect(squares.map((one) => one.read?.coverUrl)).toEqual([undefined, "https://covers.test/catalog", "https://covers.test/own"]);
});

describe("suggestBooks", () => {
  const tbr = (...titles: string[]) => titles.map((title) => ({ id: title, authors: [] as string[], coverUrl: null as string | null, ...own, book: { title, authors: ["Catalog"], coverUrl: "https://covers.test/catalog", ...catalog() } }));

  it("gives up to five of the TBR that fit, each once", async () => {
    const fitting = ["Dune", "The Dutch House", "Daisy Jones", "Dracula", "Deacon King Kong", "Dark Matter"];
    vi.mocked(model.listTbrBooks).mockResolvedValue(tbr("Emma", ...fitting));
    const titles = (await suggestBooks("user-1", "c1", 4)).map(({ title }) => title);
    expect(new Set(titles).size).toBe(5);
    expect(fitting).toEqual(expect.arrayContaining(titles));
    expect(await suggestBooks("user-1", "c1", 5)).toEqual([{ id: "Emma", title: "Emma", authors: ["Catalog"], coverUrl: "https://covers.test/catalog" }]);
    expect(await suggestBooks("user-1", "c1", 3)).toEqual([]);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
  });

  it("shows the reader's own author and cover first", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([{ ...tbr("Emma")[0], authors: ["Own"], coverUrl: "https://covers.test/own" }]);
    expect(await suggestBooks("user-1", "c1", 5)).toEqual([{ id: "Emma", title: "Emma", authors: ["Own"], coverUrl: "https://covers.test/own" }]);
  });

  it("refuses a square that isn't there", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    await expect(suggestBooks("user-1", "c1", 9)).rejects.toThrow(NotFoundError);
  });
});

it("changes how a challenge looks, and says when it's gone", async () => {
  vi.mocked(model.updateLook).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await changeLook("user-1", "c1", "TITLES");
  expect(model.updateLook).toHaveBeenCalledWith("user-1", "c1", "TITLES");
  await expect(changeLook("user-1", "c1", "COVERS")).rejects.toThrow(NotFoundError);
});

it("removes a challenge, and says when it's gone", async () => {
  vi.mocked(model.deleteChallenge).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await removeChallenge("user-1", "c1");
  expect(model.deleteChallenge).toHaveBeenCalledWith("user-1", "c1");
  await expect(removeChallenge("user-1", "c1")).rejects.toThrow(NotFoundError);
});

describe("startChallenge", () => {
  it("makes the card with its squares", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c1" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c1", kind: "ALPHABET", genre: "" }]);
    const place = await startChallenge("user-1", 2026, "ALPHABET");
    expect(place).toBe(1);
    const [userId, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect([userId, challenge, squares.length]).toEqual(["user-1", { year: 2026, kind: "ALPHABET", genre: "" }, 26]);
  });

  it("refuses a second of its kind, and a year with no journal", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue(null);
    await expect(startChallenge("user-1", 2026, "ALPHABET")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 1990, "ALPHABET")).rejects.toThrow(NotFoundError);
    expect(model.createChallenge).toHaveBeenCalledTimes(1);
  });
});

describe("the tropes challenge", () => {
  const names = ["Found Family", "First Love", ...Array.from({ length: 11 }, (_, index) => `Trope ${index}`)];
  const card = { id: "c2", year: 2026, kind: "TROPES" as const, look: "COVERS" as const, genre: "Romance", squares: [square(1, "Found Family"), square(2, "First Love")] };
  const waiting = (id: string, genre: string, trope: string) => ({ id, authors: [], coverUrl: null, ...own, book: { title: id, authors: [], coverUrl: null, ...catalog(genre, trope) } });

  beforeEach(() => {
    vi.mocked(listTopics).mockResolvedValue({ genres: ["Romance", "War"], tropes: names.map((name, index) => ({ name, genres: index ? ["Romance"] : ["Romance", "War"] })) });
    vi.mocked(model.listTbrBooks).mockResolvedValue([waiting("b1", "Romance", "First Love"), waiting("b2", "Fantasy", "Found Family")]);
    vi.mocked(model.listChallenges).mockResolvedValue([card]);
    vi.mocked(model.findChallenge).mockResolvedValue(card);
  });

  it("starts with 12 tropes of its genre, the TBR's first", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c2" });
    vi.mocked(model.listStarted).mockResolvedValue([
      { id: "c1", kind: "ALPHABET", genre: "" },
      { id: "c3", kind: "TROPES", genre: "Fantasy" },
      { id: "c2", kind: "TROPES", genre: "Romance" },
    ]);
    expect(await getTropeGenres("user-1")).toEqual([{ name: "Romance", covered: 1, tropes: 12 }]);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
    expect(await startChallenge("user-1", 2026, "TROPES", "Romance")).toBe(3);
    const [, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect(challenge).toEqual({ year: 2026, kind: "TROPES", genre: "Romance" });
    expect(squares).toHaveLength(12);
    expect(squares[0]).toEqual({ place: 1, asks: "First Love" });
  });

  it("says which cards a year has", async () => {
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c2", kind: "TROPES", genre: "Romance" }]);
    expect(await getStartedCards("user-1", 2026)).toEqual([{ kind: "TROPES", genre: "Romance" }]);
    expect(model.listStarted).toHaveBeenCalledWith("user-1", 2026);
  });

  it("refuses no genre, one with too few tropes, and a genre for the alphabet", async () => {
    await expect(startChallenge("user-1", 2026, "TROPES")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "TROPES", "War")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "ALPHABET", "Romance")).rejects.toThrow(ValidationError);
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  it("fills by the genre and trope the reader sees, their own once edited", async () => {
    const edited = read("r2", "Edited", "Romance", "Trope 1");
    Object.assign(edited.userBook, { tropeEdited: true, trope: { name: "First Love" } });
    const removed = read("r3", "Removed", "Romance", "Found Family");
    removed.userBook.tropeEdited = true;
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Plain"), read("r4", "Fantasy", "Fantasy", "Found Family"), removed, edited]);
    const [{ genre, squares, filled }] = await getChallenges("user-1", 2026);
    expect([genre, filled]).toEqual(["Romance", 1]);
    expect(squares.map((one) => one.read?.title)).toEqual([undefined, "Edited"]);
  });

  it("suggests only books of its genre with the trope", async () => {
    expect((await suggestBooks("user-1", "c2", 2)).map(({ id }) => id)).toEqual(["b1"]);
    expect(await suggestBooks("user-1", "c2", 1)).toEqual([]);
  });
});
