import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { changeChallengeLook, changeSquareBook, dealAuthors, dealBingo, dealGenres, loadSquareChoices, loadSuggestions, removeChallenge, startChallenge, startCustom } from "@/server/challenges/challenge.controller";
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
  expect(service.startChallenge).toHaveBeenCalledWith("user-1", 2026, "ALPHABET", "", undefined, undefined);
  await startChallenge(2026, "TROPES", "Romance");
  expect(service.startChallenge).toHaveBeenLastCalledWith("user-1", 2026, "TROPES", "Romance", undefined, undefined);
  expect(service.changeLook).toHaveBeenCalledWith("user-1", ID, "TITLES");
  expect(service.removeChallenge).toHaveBeenCalledWith("user-1", ID);
  expect(revalidatePath).toHaveBeenCalledTimes(4);
});

const dune = { id: "b1", title: "Dune", authors: ["Frank Herbert"], coverUrl: null };

it("deals the signed-in reader a bingo card without refreshing", async () => {
  const card = { prompts: ["A classic"], shape: "CAT" as const, fillable: 1 };
  vi.mocked(service.dealBingo).mockResolvedValueOnce(card).mockRejectedValueOnce(new ValidationError("None left.")).mockRejectedValueOnce(new Error("bug"));
  expect(await dealBingo(2026)).toEqual({ card });
  expect(service.dealBingo).toHaveBeenCalledWith("user-1", 2026);
  expect(await dealBingo(2026)).toEqual({ error: "None left." });
  await expect(dealBingo(2026)).rejects.toThrow("bug");
  expect(revalidatePath).not.toHaveBeenCalled();
});

it("deals the signed-in reader new authors, and starts with them", async () => {
  vi.mocked(service.dealAuthors).mockResolvedValueOnce(["Ann Lee"]).mockRejectedValueOnce(new ValidationError("Too few.")).mockRejectedValueOnce(new Error("bug"));
  expect(await dealAuthors(2026)).toEqual({ card: ["Ann Lee"] });
  expect(service.dealAuthors).toHaveBeenCalledWith("user-1", 2026);
  expect(await dealAuthors(2026)).toEqual({ error: "Too few." });
  await expect(dealAuthors(2026)).rejects.toThrow("bug");
  vi.mocked(service.dealGenres).mockResolvedValueOnce(["War"]);
  expect(await dealGenres(2026)).toEqual({ card: ["War"] });
  expect(service.dealGenres).toHaveBeenCalledWith("user-1", 2026);
  await startChallenge(2026, "AUTHORS", "", undefined, ["Ann Lee"]);
  expect(service.startChallenge).toHaveBeenCalledWith("user-1", 2026, "AUTHORS", "", undefined, ["Ann Lee"]);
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
    dealAuthors("2026"),
    dealGenres("2026"),
    startCustom("2026", { name: "Summer", format: "TAGS", prompts: "A gift" }),
    startCustom(2026, null),
    startChallenge(2026, "AUTHORS", "", undefined, Array(13).fill("Ann Lee")),
    startChallenge(2026, "AUTHORS", "", undefined, ["x".repeat(81)]),
    startChallenge(2026, "BINGO", "", { prompts: ["x".repeat(61)], shape: "CAT" }),
    startChallenge(2026, "BINGO", "", { prompts: Array(25).fill("A classic"), shape: "CAT" }),
    startChallenge(2026, "TROPES", 4),
    startChallenge(2026, "TROPES", "x".repeat(101)),
    changeChallengeLook(ID, "PHOTOS"),
    changeChallengeLook("c1", "TITLES"),
    loadSquareChoices(ID, 0),
    changeSquareBook(ID, 0, null),
    changeSquareBook(ID, 4, "r1"),
    changeSquareBook(ID, 4, undefined),
    changeSquareBook("c1", 4, ID),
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

it("changes the book of the signed-in reader's square, and says why when it can't", async () => {
  vi.mocked(service.listSquareChoices).mockResolvedValueOnce([{ ...dune, isFitting: true }]).mockRejectedValueOnce(new ValidationError("Changed.")).mockRejectedValueOnce(new Error("bug"));
  expect(await loadSquareChoices(ID, 4)).toEqual({ choices: [{ ...dune, isFitting: true }] });
  expect(service.listSquareChoices).toHaveBeenCalledWith("user-1", ID, 4);
  expect(await loadSquareChoices(ID, 4)).toEqual({ error: "Changed." });
  await expect(loadSquareChoices(ID, 4)).rejects.toThrow("bug");
  expect(revalidatePath).not.toHaveBeenCalled();
  expect([await changeSquareBook(ID, 4, ID), await changeSquareBook(ID, 5, null)]).toEqual([{}, {}]);
  expect(vi.mocked(service.changeSquareBook).mock.calls).toEqual([["user-1", ID, 4, ID], ["user-1", ID, 5, null]]);
  expect(revalidatePath).toHaveBeenCalledTimes(2);
});

it("starts a challenge the signed-in reader wrote, and says what's wrong with one", async () => {
  vi.mocked(service.startCustom).mockResolvedValueOnce(2).mockRejectedValueOnce(new ValidationError("Too many."));
  const typed = { name: "Summer", format: "TAGS", prompts: "By the sea\nA gift" };
  expect(await startCustom(2026, typed)).toEqual({ place: 2 });
  expect(service.startCustom).toHaveBeenCalledExactlyOnceWith("user-1", 2026, { name: "Summer", format: "TAGS", prompts: ["By the sea", "A gift"] });
  expect(await startCustom(2026, { ...typed, name: "" })).toEqual({ error: "Enter a name.", field: "name" });
  expect(await startCustom(2026, typed)).toEqual({ error: "Too many." });
});
