import { beforeEach, describe, expect, it, vi } from "vitest";
import * as userModel from "@/server/auth/user.model";
import { NotFoundError } from "@/server/errors";
import * as notebookModel from "@/server/notebook/notebook.model";
import { listChallengeYears } from "@/server/challenges/challenge.model";
import { listSeriesYears } from "@/server/series/tracked-series.model";
import { describeJournals, getCoverMessage, getJournalChoices, isSectionShown, listJournals, saveCover, setJournalSectionShown } from "@/server/notebook/notebook.service";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { listMonthPickYears } from "@/server/favorites/month-pick.model";
import { listGoalYears } from "@/server/goals/reading-goal.model";
import { listGraveYears } from "@/server/graveyard/graveyard.service";
import { listReadingDays } from "@/server/stats/stats.model";
import { getJournalYears } from "@/server/stats/stats.service";
import { listTbrYears } from "@/server/tbr/tbr.service";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/notebook/notebook.model");
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/series/tracked-series.model");
vi.mock("@/server/favorites/favorites.service", () => ({ getMonthFavorites: vi.fn() }));
vi.mock("@/server/favorites/month-pick.model");
vi.mock("@/server/goals/reading-goal.model");
vi.mock("@/server/graveyard/graveyard.service", () => ({ listGraveYears: vi.fn() }));
vi.mock("@/server/stats/stats.model");
vi.mock("@/server/stats/stats.service", () => ({ getJournalYears: vi.fn() }));
vi.mock("@/server/tbr/tbr.service", () => ({ listTbrYears: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(userModel.findUserById).mockResolvedValue(null);
  vi.mocked(getJournalYears).mockResolvedValue([2024, 2026]);
});

describe("notebook.service", () => {
  it("gets the year's message, or none", async () => {
    vi.mocked(notebookModel.findNotebook).mockResolvedValueOnce({ coverMessage: "Dragons" }).mockResolvedValueOnce(null);
    await expect(getCoverMessage("user-1", 2026)).resolves.toBe("Dragons");
    await expect(getCoverMessage("user-1", 2024)).resolves.toBeNull();
    expect(notebookModel.findNotebook).toHaveBeenCalledWith("user-1", 2026);
  });

  it("keeps the reader's own choice of sections", async () => {
    vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenJournalSections: ["mosaic"] } as never);
    expect((await getJournalChoices("user-1")).filter(({ isShown }) => !isShown).map(({ slug }) => slug)).toEqual(["mosaic"]);
    await expect(isSectionShown("user-1", "mosaic")).resolves.toBe(false);
    await expect(isSectionShown("user-1", "challenges")).resolves.toBe(true);
    await setJournalSectionShown("user-1", "challenges", false);
    expect(userModel.findUserById).toHaveBeenCalledWith("user-1");
    expect(userModel.setHiddenJournalSections).toHaveBeenCalledWith("user-1", ["mosaic", "challenges"]);
  });

  describe("listJournals", () => {
    const now = new Date("2026-06-01");
    const picks = (count: number) => Array.from({ length: 12 }, (_, index) => ({ pick: index < count ? {} : null })) as never;
    beforeEach(() => {
      vi.mocked(listTbrYears).mockResolvedValue([]);
      vi.mocked(listSeriesYears).mockResolvedValue([]);
      vi.mocked(listChallengeYears).mockResolvedValue([]);
      vi.mocked(listReadingDays).mockResolvedValue([] as never);
      vi.mocked(listMonthPickYears).mockResolvedValue([]);
      vi.mocked(listGraveYears).mockResolvedValue([]);
      vi.mocked(listGoalYears).mockResolvedValue([]);
    });

    it("leaves out of a past year what it never used, and only the matrix of this one", async () => {
      await expect(listJournals("user-1", now)).resolves.toEqual([
        { year: 2026, hidden: ["matrix"] },
        { year: 2024, hidden: ["goals", "tbr", "series", "reading-tracker", "challenges", "matrix", "graveyard"] },
      ]);
      expect(getMonthFavorites).not.toHaveBeenCalled();
      expect(listTbrYears).toHaveBeenCalledWith("user-1", [2024]);
      for (const read of [listSeriesYears, listChallengeYears, listReadingDays, listMonthPickYears, listGraveYears]) expect(read).toHaveBeenCalledWith("user-1");
    });

    it("leaves out of every year what the reader took out, each once", async () => {
      vi.mocked(userModel.findUserById).mockResolvedValue({ hiddenJournalSections: ["mosaic", "matrix"] } as never);
      vi.mocked(listTbrYears).mockResolvedValue([2024]);
      const [current, past] = await listJournals("user-1", now);
      expect(current.hidden).toEqual(["matrix", "mosaic"]);
      expect(past.hidden).toEqual(["goals", "series", "reading-tracker", "challenges", "matrix", "graveyard", "mosaic"]);
    });

    it("keeps a past year's goals once it had one, or days read", async () => {
      vi.mocked(listGoalYears).mockResolvedValue([2024]);
      expect((await listJournals("user-1", now)).at(-1)?.hidden).not.toContain("goals");
      vi.mocked(listGoalYears).mockResolvedValue([2023]);
      expect((await listJournals("user-1", now)).at(-1)?.hidden).toContain("goals");
      expect(listGoalYears).toHaveBeenCalledWith("user-1");
    });

    it("keeps what a past year used", async () => {
      vi.mocked(listTbrYears).mockResolvedValue([2024]);
      vi.mocked(listSeriesYears).mockResolvedValue([2024]);
      vi.mocked(listChallengeYears).mockResolvedValue([2024]);
      vi.mocked(listReadingDays).mockResolvedValue([{ date: new Date("2024-12-31") }] as never);
      vi.mocked(listMonthPickYears).mockResolvedValue([2024]);
      vi.mocked(getMonthFavorites).mockResolvedValue(picks(2));
      vi.mocked(listGraveYears).mockResolvedValue([2024]);
      expect((await listJournals("user-1", now)).at(-1)).toEqual({ year: 2024, hidden: [] });
    });

    it.each([2024, 2026])("has a matrix in %i only with two books of the month that still count", async (year) => {
      vi.mocked(listMonthPickYears).mockResolvedValue([year]);
      vi.mocked(getMonthFavorites).mockResolvedValueOnce(picks(1)).mockResolvedValueOnce(picks(2));
      const hidden = async () => (await describeJournals("user-1", [year], now))[0].hidden;
      expect(await hidden()).toContain("matrix");
      expect(await hidden()).not.toContain("matrix");
    });

    it("reads only the books of the month for years that aren't over", async () => {
      await expect(describeJournals("user-1", [2026], now)).resolves.toEqual([{ year: 2026, hidden: ["matrix"] }]);
      for (const read of [listTbrYears, listSeriesYears, listChallengeYears, listReadingDays, listGraveYears]) expect(read).not.toHaveBeenCalled();
    });
  });

  it("saves a message only for a year with a journal", async () => {
    await saveCover("user-1", { year: 2024, message: "Dragons" });
    expect(notebookModel.saveCoverMessage).toHaveBeenCalledWith("user-1", { year: 2024, message: "Dragons" });
    await expect(saveCover("user-1", { year: 2025, message: "Dragons" })).rejects.toThrow(NotFoundError);
    expect(notebookModel.saveCoverMessage).toHaveBeenCalledTimes(1);
  });
});
