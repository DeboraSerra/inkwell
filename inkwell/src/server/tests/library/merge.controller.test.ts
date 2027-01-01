import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import * as mergeService from "@/server/library/merge.service";
import type { MergeChoices } from "@/types/library.type";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/library/merge.service");

const controller = await import("@/server/library/merge.controller");
const service = vi.mocked(mergeService);
const choices: MergeChoices = {
  main: "this",
  details: { coverUrl: "this", authors: "other", pageCount: "this", audioMinutes: "this", genre: "this", trope: "this", tags: "this" },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it("previews and merges for the signed-in user", async () => {
  service.previewMerge.mockResolvedValue({ reads: 1 } as never);
  expect(await controller.previewMerge("a", "b")).toEqual({ preview: { reads: 1 } });
  expect(service.previewMerge).toHaveBeenCalledWith("user-1", "a", "b");
  expect(await controller.mergeBooks("a", "b", choices)).toEqual({});
  expect(service.mergeBooks).toHaveBeenCalledWith("user-1", "a", "b", choices);
});

it("refuses what isn't valid without calling the service", async () => {
  const error = "That request isn't valid.";
  expect(await controller.previewMerge("a", "")).toEqual({ error });
  expect(await controller.mergeBooks("a", "b", { ...choices, main: "both" } as never)).toEqual({ error });
  expect(await controller.mergeBooks("a", "b", { main: "this", details: { coverUrl: "this" } } as never)).toEqual({ error });
  expect(service.mergeBooks).not.toHaveBeenCalled();
});

it("shows the reader's errors and lets a bug through", async () => {
  service.previewMerge.mockRejectedValueOnce(new NotFoundError("Gone"));
  expect(await controller.previewMerge("a", "b")).toEqual({ error: "Gone" });
  service.mergeBooks.mockRejectedValueOnce(new NotFoundError("Gone"));
  expect(await controller.mergeBooks("a", "b", choices)).toEqual({ error: "Gone" });
  service.mergeBooks.mockRejectedValueOnce(new Error("bug"));
  await expect(controller.mergeBooks("a", "b", choices)).rejects.toThrow("bug");
});
