import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import { saveCover } from "@/server/notebook/notebook.controller";
import * as notebookService from "@/server/notebook/notebook.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/notebook/notebook.service");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("saveCover", () => {
  it("saves the signed-in reader's cover and refreshes it", async () => {
    await expect(saveCover(2026, "Dragons")).resolves.toEqual({});
    expect(notebookService.saveCover).toHaveBeenCalledWith("user-1", { year: 2026, message: "Dragons" });
    expect(revalidatePath).toHaveBeenCalledWith("/journal/2026");
  });

  it("refuses a bad message, and anyone signed out", async () => {
    expect((await saveCover(2026, "a".repeat(81))).error).toBeTruthy();
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(saveCover(2026, "Dragons")).rejects.toThrow("redirect");
    expect(notebookService.saveCover).not.toHaveBeenCalled();
  });

  it("says so for a year with no journal, and hides nothing unexpected", async () => {
    vi.mocked(notebookService.saveCover).mockRejectedValueOnce(new NotFoundError("There's no journal for that year.")).mockRejectedValueOnce(new Error("database"));
    await expect(saveCover(1990, "Dragons")).resolves.toEqual({ error: "There's no journal for that year." });
    await expect(saveCover(2026, "Dragons")).rejects.toThrow("database");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
