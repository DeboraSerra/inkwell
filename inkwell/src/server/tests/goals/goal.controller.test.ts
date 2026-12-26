import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { setYearlyGoal } from "@/server/goals/goal.controller";
import * as goalService from "@/server/goals/goal.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/goals/goal.service");

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("setYearlyGoal", () => {
  it("saves the signed-in reader's goal and refreshes where it shows", async () => {
    await expect(setYearlyGoal("24")).resolves.toEqual({});
    expect(goalService.setYearlyGoal).toHaveBeenCalledWith("user-1", 24);
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("refuses a bad number, and anyone signed out", async () => {
    expect((await setYearlyGoal("0")).error).toBeTruthy();
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(setYearlyGoal("24")).rejects.toThrow("redirect");
    expect(goalService.setYearlyGoal).not.toHaveBeenCalled();
  });
});
