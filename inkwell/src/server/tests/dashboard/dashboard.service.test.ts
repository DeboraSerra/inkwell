import { beforeEach, describe, expect, it, vi } from "vitest";
import * as userModel from "@/server/auth/user.model";
import { ValidationError } from "@/server/errors";
import { lockedSections } from "@/server/plan/plan.rules";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/plan/plan.rules", () => ({ lockedSections: vi.fn() }));

const service = await import("@/server/dashboard/dashboard.service");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(lockedSections).mockReturnValue([]);
  vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenSections: ["goals"] } as never);
});

describe("getShownSections", () => {
  it("leaves out what the reader hides", async () => {
    const shown = await service.getShownSections("user-1");
    expect(userModel.findUserById).toHaveBeenCalledWith("user-1");
    expect(shown).toContain("calendar");
    expect(shown).not.toContain("goals");
  });

  it("leaves out what the plan does", async () => {
    vi.mocked(lockedSections).mockReturnValue(["calendar"]);
    expect(await service.getShownSections("user-1")).not.toContain("calendar");
  });
});

describe("setSectionShown", () => {
  it("adds to what the reader already hides", async () => {
    await service.setSectionShown("user-1", "pages", false);
    expect(userModel.setHiddenSections).toHaveBeenCalledWith("user-1", ["goals", "pages"]);
  });

  it("refuses a section the plan leaves out, keeping the choice", async () => {
    vi.mocked(lockedSections).mockReturnValue(["goals"]);
    await expect(service.setSectionShown("user-1", "goals", true)).rejects.toThrow(ValidationError);
    expect(userModel.setHiddenSections).not.toHaveBeenCalled();
  });
});
