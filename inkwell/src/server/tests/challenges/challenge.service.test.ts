import { beforeEach, describe, expect, it, vi } from "vitest";
import * as model from "@/server/challenges/challenge.model";
import { changeLook, getChallenges, removeChallenge, startChallenge, suggestBooks } from "@/server/challenges/challenge.service";
import { NotFoundError, ValidationError } from "@/server/errors";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/stats/stats.service");

const read = (id: string, title: string) => ({ id, userBook: { id: `book-${id}`, coverUrl: null as string | null, book: { title, coverUrl: "https://covers.test/catalog" } } });
const square = (place: number, asks: string) => ({ place, asks });
const alphabet = { id: "c1", year: 2026, kind: "ALPHABET" as const, look: "TITLES" as const, squares: [square(3, "C"), square(4, "D"), square(5, "E")] };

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
  const tbr = (...titles: string[]) => titles.map((title) => ({ id: title, authors: [] as string[], coverUrl: null as string | null, book: { title, authors: ["Catalog"], coverUrl: "https://covers.test/catalog" } }));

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
    vi.mocked(model.listStartedKinds).mockResolvedValue([{ kind: "ALPHABET" }]);
    const place = await startChallenge("user-1", 2026, "ALPHABET");
    expect(place).toBe(1);
    const [userId, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect([userId, challenge, squares.length]).toEqual(["user-1", { year: 2026, kind: "ALPHABET" }, 26]);
  });

  it("refuses a second of its kind, and a year with no journal", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue(null);
    await expect(startChallenge("user-1", 2026, "ALPHABET")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 1990, "ALPHABET")).rejects.toThrow(NotFoundError);
    expect(model.createChallenge).toHaveBeenCalledTimes(1);
  });
});
