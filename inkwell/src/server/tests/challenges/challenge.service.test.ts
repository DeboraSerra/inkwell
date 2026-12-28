import { beforeEach, describe, expect, it, vi } from "vitest";
import * as model from "@/server/challenges/challenge.model";
import { chooseRead, getChallenges, startChallenge } from "@/server/challenges/challenge.service";
import { NotFoundError, ValidationError } from "@/server/errors";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/stats/stats.service");

const read = (id: string, title: string) => ({ id, userBook: { book: { title } } });
const square = (place: number, asks: string, readId: string | null = null) => ({ place, asks, readId, keptEmpty: false });
const alphabet = { id: "c1", year: 2026, kind: "ALPHABET" as const, squares: [square(3, "C"), square(4, "D"), square(5, "E")] };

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
  expect(model.listFinishedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"), undefined);
});

describe("startChallenge", () => {
  it("makes the card with its squares", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c1" });
    await startChallenge("user-1", 2026, "ALPHABET");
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

describe("chooseRead", () => {
  it("puts a read in its square, or keeps it empty", async () => {
    await chooseRead("user-1", "c1", 4, "r2");
    expect(model.lockChallenge).toHaveBeenCalledWith("user-1", "c1", "tx");
    expect(model.updateSquare).toHaveBeenLastCalledWith("user-1", "c1", 4, { readId: "r2", keptEmpty: false }, "tx");
    await chooseRead("user-1", "c1", 4, null);
    expect(model.updateSquare).toHaveBeenLastCalledWith("user-1", "c1", 4, { readId: null, keptEmpty: true }, "tx");
  });

  it("refuses a read of another year or reader, one that doesn't fit, and one already in the card", async () => {
    await expect(chooseRead("user-1", "c1", 4, "other")).rejects.toThrow("isn't one you finished in 2026");
    await expect(chooseRead("user-1", "c1", 3, "r1")).rejects.toThrow("Dune doesn't fit C.");
    vi.mocked(model.findChallenge).mockResolvedValue({ ...alphabet, squares: [square(4, "D"), square(5, "D", "r1")] });
    await expect(chooseRead("user-1", "c1", 4, "r1")).rejects.toThrow("already in another square");
    expect(model.updateSquare).not.toHaveBeenCalled();
  });

  it("refuses a challenge or a square that isn't there", async () => {
    await expect(chooseRead("user-1", "c1", 9, null)).rejects.toThrow(NotFoundError);
    vi.mocked(model.findChallenge).mockResolvedValue(null);
    await expect(chooseRead("user-1", "c1", 4, null)).rejects.toThrow(NotFoundError);
  });
});
