import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, ValidationError } from "@/server/errors";
import { SERIES_PER_YEAR } from "@/server/series/series.rules";
import { addSeries, editSeries, getTrackedSeries, removeSeries } from "@/server/series/series.service";
import * as model from "@/server/series/tracked-series.model";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/series/tracked-series.model");
vi.mock("@/server/stats/stats.service");

const row = (id: string, name: string, position: number, bookCount = 7) => ({ id, name, bookCount, position });
const potter = row("s1", "Harry Potter", 1);
const maas = row("s2", "Sarah J. Maas", 4, 10);
const details = { name: "Bridgerton", bookCount: 9 };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getJournalYears).mockResolvedValue([2025, 2026]);
  vi.mocked(model.listTrackedSeries).mockResolvedValue([potter, maas]);
});

it("lists a year's series without their places", async () => {
  expect(await getTrackedSeries("user-1", 2026)).toEqual([
    { id: "s1", name: "Harry Potter", bookCount: 7 },
    { id: "s2", name: "Sarah J. Maas", bookCount: 10 },
  ]);
  expect(model.listTrackedSeries).toHaveBeenCalledWith("user-1", 2026);
});

describe("addSeries", () => {
  it("puts it at the end, and says which page that is", async () => {
    vi.mocked(model.createTrackedSeries).mockResolvedValue({ id: "new" });
    const full = Array.from({ length: 6 }, (_, index) => row(`f${index}`, `Series ${index}`, index));
    vi.mocked(model.listTrackedSeries).mockResolvedValueOnce([potter, maas]).mockResolvedValueOnce([...full, row("new", "Bridgerton", 9)]);
    expect(await addSeries("user-1", 2026, details)).toBe(2);
    expect(model.createTrackedSeries).toHaveBeenCalledWith("user-1", { ...details, year: 2026, position: 5 });
  });

  it("refuses a year with no journal, a name already there and one too many", async () => {
    await expect(addSeries("user-1", 1990, details)).rejects.toThrow(NotFoundError);
    await expect(addSeries("user-1", 2026, { ...details, name: "sarah j maas" })).rejects.toThrow("Sarah J. Maas is already on this year's list.");
    vi.mocked(model.listTrackedSeries).mockResolvedValue(Array.from({ length: SERIES_PER_YEAR }, (_, index) => row(`${index}`, `Series ${index}`, index)));
    await expect(addSeries("user-1", 2026, details)).rejects.toThrow(ValidationError);
    expect(model.createTrackedSeries).not.toHaveBeenCalled();
  });
});

describe("editSeries", () => {
  it("changes this reader's, which can keep its name", async () => {
    vi.mocked(model.findTrackedSeries).mockResolvedValue({ year: 2025 });
    vi.mocked(model.updateTrackedSeries).mockResolvedValue(true);
    expect(await editSeries("user-1", "s1", { name: "harry potter", bookCount: 8 })).toBe(1);
    expect(model.listTrackedSeries).toHaveBeenCalledWith("user-1", 2025);
    expect(model.updateTrackedSeries).toHaveBeenCalledWith("user-1", "s1", { name: "harry potter", bookCount: 8 });
  });

  it("refuses another's name, and a series that's gone or another reader's", async () => {
    vi.mocked(model.findTrackedSeries).mockResolvedValueOnce({ year: 2026 }).mockResolvedValue(null);
    await expect(editSeries("user-1", "s1", { ...details, name: "Sarah J. Maas" })).rejects.toThrow(ValidationError);
    await expect(editSeries("user-1", "other", details)).rejects.toThrow(NotFoundError);
    expect(model.updateTrackedSeries).not.toHaveBeenCalled();
  });
});

it("says when the series to remove isn't there", async () => {
  vi.mocked(model.deleteTrackedSeries).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await expect(removeSeries("user-1", "s1")).resolves.toBeUndefined();
  await expect(removeSeries("user-1", "s1")).rejects.toThrow(NotFoundError);
});
