import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "@/server/errors";
import * as notebookModel from "@/server/notebook/notebook.model";
import { listChallengeYears } from "@/server/challenges/challenge.model";
import { listSeriesYears } from "@/server/series/tracked-series.model";
import { getCoverMessage, listJournals, saveCover } from "@/server/notebook/notebook.service";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/notebook/notebook.model");
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/series/tracked-series.model");
vi.mock("@/server/stats/stats.service", () => ({ getJournalYears: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getJournalYears).mockResolvedValue([2024, 2026]);
});

describe("notebook.service", () => {
  it("gets the year's message, or none", async () => {
    vi.mocked(notebookModel.findNotebook).mockResolvedValueOnce({ coverMessage: "Dragons" }).mockResolvedValueOnce(null);
    await expect(getCoverMessage("user-1", 2026)).resolves.toBe("Dragons");
    await expect(getCoverMessage("user-1", 2024)).resolves.toBeNull();
    expect(notebookModel.findNotebook).toHaveBeenCalledWith("user-1", 2026);
  });

  it("lists the notebooks, each without the sections it can't have", async () => {
    vi.mocked(getJournalYears).mockResolvedValue([2024, 2025, 2026]);
    vi.mocked(listSeriesYears).mockResolvedValue([2025]);
    vi.mocked(listChallengeYears).mockResolvedValue([]);
    await expect(listJournals("user-1", new Date("2026-06-01"))).resolves.toEqual([
      { year: 2024, hidden: ["series", "challenges"] },
      { year: 2025, hidden: ["challenges"] },
      { year: 2026, hidden: [] },
    ]);
    expect(listSeriesYears).toHaveBeenCalledWith("user-1");
    expect(listChallengeYears).toHaveBeenCalledWith("user-1");
  });

  it("saves a message only for a year with a journal", async () => {
    await saveCover("user-1", { year: 2024, message: "Dragons" });
    expect(notebookModel.saveCoverMessage).toHaveBeenCalledWith("user-1", { year: 2024, message: "Dragons" });
    await expect(saveCover("user-1", { year: 2025, message: "Dragons" })).rejects.toThrow(NotFoundError);
    expect(notebookModel.saveCoverMessage).toHaveBeenCalledTimes(1);
  });
});
