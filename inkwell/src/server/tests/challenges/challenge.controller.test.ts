import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { changeChallengeLook, dealBingo, loadSuggestions, removeChallenge, startChallenge } from "@/server/challenges/challenge.controller";
import * as service from "@/server/challenges/challenge.service";
import { ValidationError } from "@/server/errors";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/challenges/challenge.service");

const ID = "0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a11";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it("changes the signed-in reader's challenges, and refreshes the journal", async () => {
  vi.mocked(service.startChallenge).mockResolvedValue(1);
  expect(await startChallenge(2026, "ALPHABET")).toEqual({ place: 1 });
  expect(await changeChallengeLook(ID, "TITLES")).toEqual({});
  expect(await removeChallenge(ID)).toEqual({});
  expect(service.startChallenge).toHaveBeenCalledWith("user-1", 2026, "ALPHABET", "", undefined);
  await startChallenge(2026, "TROPES", "Romance");
  expect(service.startChallenge).toHaveBeenLastCalledWith("user-1", 2026, "TROPES", "Romance", undefined);
  expect(service.changeLook).toHaveBeenCalledWith("user-1", ID, "TITLES");
  expect(service.removeChallenge).toHaveBeenCalledWith("user-1", ID);
  expect(revalidatePath).toHaveBeenCalledTimes(4);
});

const dune = { id: "b1", title: "Dune", authors: ["Frank Herbert"], coverUrl: null };

it("deals the signed-in reader a bingo card without refreshing", async () => {
  const card = { prompts: ["A classic"], shape: "CAT" as const };
  vi.mocked(service.dealBingo).mockResolvedValueOnce(card).mockRejectedValueOnce(new ValidationError("None left.")).mockRejectedValueOnce(new Error("bug"));
  expect(await dealBingo(2026)).toEqual({ card });
  expect(service.dealBingo).toHaveBeenCalledWith("user-1", 2026);
  expect(await dealBingo(2026)).toEqual({ error: "None left." });
  await expect(dealBingo(2026)).rejects.toThrow("bug");
  expect(revalidatePath).not.toHaveBeenCalled();
});

it("gives suggestions without refreshing", async () => {
  vi.mocked(service.suggestBooks).mockResolvedValue([dune]);
  expect(await loadSuggestions(ID, 4)).toEqual({ suggestions: [dune] });
  expect(service.suggestBooks).toHaveBeenCalledWith("user-1", ID, 4);
  expect(revalidatePath).not.toHaveBeenCalled();
});

it("refuses what isn't a year, a challenge or a square", async () => {
  const refused = [
    startChallenge("2026", "ALPHABET"),
    startChallenge(2026, "MATRIX"),
    startChallenge(2026, "BINGO", "", ["A classic"]),
    startChallenge(2026, "BINGO", "", { prompts: ["A classic"], shape: "GHOST" }),
    dealBingo("2026"),
    startChallenge(2026, "BINGO", "", { prompts: ["x".repeat(61)], shape: "CAT" }),
    startChallenge(2026, "BINGO", "", { prompts: Array(25).fill("A classic"), shape: "CAT" }),
    startChallenge(2026, "TROPES", 4),
    startChallenge(2026, "TROPES", "x".repeat(101)),
    changeChallengeLook(ID, "PHOTOS"),
    changeChallengeLook("c1", "TITLES"),
    loadSuggestions(ID, 0),
    loadSuggestions(ID, "4"),
    loadSuggestions(null, 4),
    removeChallenge("c1"),
  ];
  for (const { error } of await Promise.all(refused)) expect(error).toBeTruthy();
  for (const call of Object.values(service)) expect(call).not.toHaveBeenCalled();
});

it("says why a service refused, and lets a bug through", async () => {
  vi.mocked(service.changeLook).mockRejectedValueOnce(new ValidationError("No.")).mockRejectedValueOnce(new Error("bug"));
  vi.mocked(service.suggestBooks).mockRejectedValueOnce(new ValidationError("Gone.")).mockRejectedValueOnce(new Error("bug"));
  expect(await changeChallengeLook(ID, "COVERS")).toEqual({ error: "No." });
  expect(revalidatePath).not.toHaveBeenCalled();
  await expect(changeChallengeLook(ID, "COVERS")).rejects.toThrow("bug");
  expect(await loadSuggestions(ID, 4)).toEqual({ error: "Gone." });
  await expect(loadSuggestions(ID, 4)).rejects.toThrow("bug");
});
