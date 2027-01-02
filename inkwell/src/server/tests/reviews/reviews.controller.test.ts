import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import { saveRatings, saveReviewText } from "@/server/reviews/reviews.controller";
import * as service from "@/server/reviews/reviews.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/reviews/reviews.service");

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it.each([[1, 0], [10, 5], [null, 3], [4, null], [null, null]])("saves %s half stars and %s peppers", async (rating, spice) => {
  expect(await saveRatings(READ, rating, spice, ["AUDIO", "EBOOK", "AUDIO"])).toEqual({});
  expect(service.saveRatings).toHaveBeenCalledWith("user-1", READ, { rating, spice, formatsRead: ["EBOOK", "AUDIO"] });
  expect(revalidatePath).toHaveBeenCalledWith("/");
});

it.each([
  ["no stars", READ, 0, 1],
  ["over five stars", READ, 11, 1],
  ["a quarter of a star", READ, 6.5, 1],
  ["text", READ, "7", 1],
  ["nothing sent", READ, undefined, 1],
  ["less than no spice", READ, 5, -1],
  ["over five peppers", READ, 5, 6],
  ["half a pepper", READ, 5, 1.5],
  ["another kind of id", "r1", 5, 1],
])("refuses %s", async (_, read, rating, spice) => {
  expect((await saveRatings(read, rating, spice, [])).error).toBeTruthy();
  expect(service.saveRatings).not.toHaveBeenCalled();
});

it.each([["another format", ["VINYL"]], ["text", "EBOOK"], ["nothing sent", undefined], ["too many", ["EBOOK", "EBOOK", "EBOOK", "EBOOK"]]])("refuses formats that are %s", async (_, formats) => {
  expect((await saveRatings(READ, 5, null, formats)).error).toBeTruthy();
  expect(service.saveRatings).not.toHaveBeenCalled();
});

it("says why it can't save, and asks who is signed in first", async () => {
  vi.mocked(service.saveRatings).mockRejectedValueOnce(new NotFoundError("Gone.")).mockRejectedValueOnce(new Error("bug"));
  expect(await saveRatings(READ, 5, null, [])).toEqual({ error: "Gone." });
  await expect(saveRatings(READ, 5, null, [])).rejects.toThrow("bug");
  expect(revalidatePath).not.toHaveBeenCalled();
  vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
  await expect(saveRatings(READ, 5, null, [])).rejects.toThrow("redirect");
  expect(service.saveRatings).toHaveBeenCalledTimes(2);
});

const written = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

it("saves the text, and nothing for a blank one", async () => {
  expect(await saveReviewText(READ, written("Lovely."))).toEqual({});
  expect(service.saveText).toHaveBeenCalledWith("user-1", READ, written("Lovely."));
  expect(revalidatePath).toHaveBeenCalledWith("/journal/[year]/[[...page]]", "page");
  expect(await saveReviewText(READ, written("  "))).toEqual({});
  expect(service.saveText).toHaveBeenLastCalledWith("user-1", READ, null);
});

it("refuses a text that can't be read, and says why it can't save", async () => {
  expect((await saveReviewText("r1", written("Lovely."))).error).toBeTruthy();
  expect((await saveReviewText(READ, "<p>Lovely.</p>")).error).toBeTruthy();
  expect(service.saveText).not.toHaveBeenCalled();
  vi.mocked(service.saveText).mockRejectedValueOnce(new NotFoundError("Gone.")).mockRejectedValueOnce(new Error("bug"));
  expect(await saveReviewText(READ, written("Lovely."))).toEqual({ error: "Gone." });
  await expect(saveReviewText(READ, written("Lovely."))).rejects.toThrow("bug");
  vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
  await expect(saveReviewText(READ, written("Lovely."))).rejects.toThrow("redirect");
});
