import { beforeEach, describe, expect, it, vi } from "vitest";
import * as userModel from "@/server/auth/user.model";
import { getStartedCards } from "@/server/challenges/challenge.service";
import { ValidationError } from "@/server/errors";
import { lockedSections } from "@/server/plan/plan.rules";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/challenges/challenge.service");
vi.mock("@/server/plan/plan.rules", () => ({ lockedSections: vi.fn() }));

const service = await import("@/server/dashboard/dashboard.service");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(lockedSections).mockReturnValue([]);
  vi.mocked(getStartedCards).mockResolvedValue([]);
  vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenSections: ["goals"] } as never);
});

describe("getYearSections", () => {
  it("has the challenges only in a year with one of a kind the reader shows", async () => {
    vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenSections: ["challenge:BINGO"] } as never);
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "BINGO", genre: "" }]);
    const { shown, sections } = await service.getYearSections("user-1", 2026);
    expect(getStartedCards).toHaveBeenCalledWith("user-1", 2026);
    expect(shown).toContain("challenges");
    expect(sections).toEqual(shown.filter((section) => section !== "challenges"));
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "GENRES", genre: "" }]);
    expect((await service.getYearSections("user-1", 2026)).sections).toContain("challenges");
  });

  it("leaves out what the reader hides", async () => {
    const { shown } = await service.getYearSections("user-1", 2026);
    expect(userModel.findUserById).toHaveBeenCalledWith("user-1");
    expect(shown).toContain("calendar");
    expect(shown).not.toContain("goals");
  });

  it("leaves out what the plan does", async () => {
    vi.mocked(lockedSections).mockReturnValue(["calendar"]);
    expect((await service.getYearSections("user-1", 2026)).shown).not.toContain("calendar");
  });
});

describe("getShownChallenges", () => {
  it("leaves out the kinds the reader hides", async () => {
    vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenSections: ["challenge:GENRES"] } as never);
    const shown = await service.getShownChallenges("user-1");
    expect(userModel.findUserById).toHaveBeenCalledWith("user-1");
    expect(shown).toContain("BINGO");
    expect(shown).not.toContain("GENRES");
  });
});

describe("setSectionShown", () => {
  it("refuses a kind of challenge when the plan leaves the section out", async () => {
    vi.mocked(lockedSections).mockReturnValue(["challenges"]);
    await expect(service.setSectionShown("user-1", "challenge:BINGO", false)).rejects.toThrow(ValidationError);
    expect(userModel.setHiddenSections).not.toHaveBeenCalled();
  });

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
