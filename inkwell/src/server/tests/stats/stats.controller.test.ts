import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { loadReadingMonth } from "@/server/stats/stats.controller";
import { getReadingMonth } from "@/server/stats/stats.service";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getReadingMonth: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("loadReadingMonth", () => {
  it("loads the signed-in reader's month", async () => {
    const reading = { month: "2026-11", days: [] };
    vi.mocked(getReadingMonth).mockResolvedValue(reading);
    await expect(loadReadingMonth("2026-11")).resolves.toEqual({ reading });
    expect(getReadingMonth).toHaveBeenCalledWith("user-1", {
      month: "2026-11",
      from: new Date("2026-11-01"),
      to: new Date("2026-11-30"),
    });
  });

  it("refuses a bad month, and anyone signed out", async () => {
    expect((await loadReadingMonth("2999-01")).error).toBeTruthy();
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(loadReadingMonth("2026-11")).rejects.toThrow("redirect");
    expect(getReadingMonth).not.toHaveBeenCalled();
  });
});
