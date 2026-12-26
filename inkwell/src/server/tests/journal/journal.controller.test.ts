import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { ValidationError } from "@/server/errors";
import { markReadToday, trackProgress } from "@/server/journal/journal.controller";
import * as journalService from "@/server/journal/journal.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/journal/journal.service");

const service = vi.mocked(journalService);
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("trackProgress", () => {
  it("saves the signed-in user's progress and shows it again", async () => {
    service.trackProgress.mockResolvedValue(45);
    await expect(trackProgress("ub-1", form({ measure: "PERCENT", value: "45" }))).resolves.toEqual({ percent: 45 });
    expect(service.trackProgress).toHaveBeenCalledWith(
      "user-1",
      "ub-1",
      expect.objectContaining({ measure: "PERCENT", value: 45, date: expect.any(Date) }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/books/ub-1");
  });

  it("shows the shelves again once a book is finished", async () => {
    service.trackProgress.mockResolvedValue(100);
    await trackProgress("ub-1", form({ measure: "PERCENT", finished: "1" }));
    expect(revalidatePath).toHaveBeenCalledWith("/books/shelves");
  });

  it("says what's wrong without saving", async () => {
    await expect(trackProgress("ub-1", form({ measure: "PERCENT", value: "450" }))).resolves.toEqual({
      error: "Enter a percentage from 0 to 100.",
    });
    expect(service.trackProgress).not.toHaveBeenCalled();
  });

  it("shows a refusal and lets a bug through", async () => {
    service.trackProgress.mockRejectedValueOnce(new ValidationError("This book has 320 pages."));
    await expect(trackProgress("ub-1", form({ measure: "PAGE", value: "400" }))).resolves.toEqual({
      error: "This book has 320 pages.",
    });
    service.trackProgress.mockRejectedValueOnce(new Error("database down"));
    await expect(trackProgress("ub-1", form({ measure: "PAGE", value: "4" }))).rejects.toThrow("database down");
  });

  it("needs a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(trackProgress("ub-1", form({ measure: "PERCENT", value: "45" }))).rejects.toThrow("redirect");
    expect(service.trackProgress).not.toHaveBeenCalled();
  });
});

describe("markReadToday", () => {
  it("records the reader's day for the signed-in user", async () => {
    await expect(markReadToday("ub-1", "2026-12-25")).resolves.toEqual({});
    expect(service.markRead).toHaveBeenCalledWith("user-1", "ub-1", new Date("2026-12-25T00:00:00Z"));
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/books/ub-1");
  });

  it("rejects a bad request, and shows a refusal", async () => {
    await expect(markReadToday("", "2026-12-25")).resolves.toEqual({ error: "That request isn't valid." });
    await expect(markReadToday("ub-1", { day: 1 })).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.markRead).not.toHaveBeenCalled();
    service.markRead.mockRejectedValue(new ValidationError("Move this book to Reading."));
    await expect(markReadToday("ub-1", "2026-12-25")).resolves.toEqual({ error: "Move this book to Reading." });
  });

  it("needs a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(markReadToday("ub-1", "2026-12-25")).rejects.toThrow("redirect");
  });
});
