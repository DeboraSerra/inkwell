import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError, ValidationError } from "@/server/errors";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import { addSeries, bringUnfinishedSeries, chooseSeriesBooks, editSeries, loadSeriesLibrary, removeSeries } from "@/server/series/series.controller";
import { FewerSquaresError } from "@/server/series/series.rules";
import * as service from "@/server/series/series.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/notebook/notebook.request", () => ({ isNotebookWide: vi.fn() }));
vi.mock("@/server/series/series.service");

const ID = "0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a11";
const typed = { name: "Harry Potter", bookCount: "7" };
const added = { ...typed, books: [] };
const series = { name: "Harry Potter", bookCount: 7 };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(isNotebookWide).mockResolvedValue(true);
});

describe("the series tracker's actions", () => {
  it("save for the signed-in reader, refresh the journal and say the page", async () => {
    vi.mocked(service.addSeries).mockResolvedValue(2);
    vi.mocked(service.editSeries).mockResolvedValue(1);
    expect(await addSeries(2026, added)).toEqual({ page: 2 });
    expect(await editSeries(ID, typed)).toEqual({ page: 1 });
    expect(await removeSeries(ID)).toEqual({});
    expect(service.addSeries).toHaveBeenCalledWith("user-1", 2026, { ...series, books: [] }, true);
    expect(service.editSeries).toHaveBeenCalledWith("user-1", ID, series, true);
    expect(service.removeSeries).toHaveBeenCalledWith("user-1", ID);
    vi.mocked(service.chooseBooks).mockResolvedValue(1);
    expect(await chooseSeriesBooks(ID, [{ square: 2, bookId: ID }])).toEqual({ page: 1 });
    expect(service.chooseBooks).toHaveBeenCalledWith("user-1", ID, [{ square: 2, bookId: ID }], true);
    expect(revalidatePath).toHaveBeenCalledTimes(4);
    vi.mocked(service.listLibrary).mockResolvedValue([]);
    expect(await loadSeriesLibrary()).toEqual({ books: [] });
    expect(service.listLibrary).toHaveBeenCalledWith("user-1");
  });

  it("refuse what isn't a year, an id or a series", async () => {
    for (const year of ["2026", 20.5, null]) expect((await addSeries(year, added)).error).toBeTruthy();
    for (const id of ["s1", null, { not: "" }]) {
      expect((await editSeries(id, typed)).error).toBeTruthy();
      expect((await removeSeries(id)).error).toBeTruthy();
      expect((await chooseSeriesBooks(id, [])).error).toBeTruthy();
    }
    expect(await addSeries(2026, { ...added, name: "" })).toMatchObject({ field: "name" });
    expect(await editSeries(ID, { ...typed, bookCount: "0" })).toMatchObject({ field: "bookCount" });
    expect((await chooseSeriesBooks(ID, [{ square: 0, bookId: ID }])).error).toBeTruthy();
    for (const call of Object.values(service)) expect(call).not.toHaveBeenCalled();
  });

  it("refuse anyone signed out", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(addSeries(2026, added)).rejects.toThrow("redirect");
    await expect(editSeries(ID, typed)).rejects.toThrow("redirect");
    await expect(removeSeries(ID)).rejects.toThrow("redirect");
    await expect(chooseSeriesBooks(ID, [])).rejects.toThrow("redirect");
    await expect(loadSeriesLibrary()).rejects.toThrow("redirect");
  });

  it("say what the service refused, by the name when it's that, and hide nothing unexpected", async () => {
    vi.mocked(service.addSeries).mockRejectedValueOnce(new ValidationError("Already there.")).mockRejectedValueOnce(new Error("database"));
    vi.mocked(service.editSeries).mockRejectedValue(new NotFoundError("Gone."));
    vi.mocked(service.removeSeries).mockRejectedValueOnce(new NotFoundError("Gone.")).mockRejectedValueOnce(new Error("database"));
    expect(await addSeries(2026, added)).toEqual({ error: "Already there.", field: "name" });
    await expect(addSeries(2026, added)).rejects.toThrow("database");
    expect(await editSeries(ID, typed)).toEqual({ error: "Gone." });
    expect(await removeSeries(ID)).toEqual({ error: "Gone." });
    vi.mocked(service.editSeries).mockRejectedValue(new FewerSquaresError("Fewer."));
    expect(await editSeries(ID, typed)).toEqual({ error: "Fewer.", field: "bookCount" });
    vi.mocked(service.chooseBooks).mockRejectedValue(new ValidationError("Not yours."));
    expect(await chooseSeriesBooks(ID, [])).toEqual({ error: "Not yours." });
    await expect(removeSeries(ID)).rejects.toThrow("database");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("bringUnfinishedSeries", () => {
  it("brings the signed-in reader's, and refreshes the journal", async () => {
    vi.mocked(service.bringUnfinished).mockResolvedValue(3);
    expect(await bringUnfinishedSeries(2027)).toEqual({ count: 3 });
    expect(service.bringUnfinished).toHaveBeenCalledWith("user-1", 2027);
    expect(revalidatePath).toHaveBeenCalledTimes(1);
  });

  it("refuses a bad year, one with no journal and anyone signed out", async () => {
    expect((await bringUnfinishedSeries("soon")).error).toBeTruthy();
    expect(service.bringUnfinished).not.toHaveBeenCalled();
    vi.mocked(service.bringUnfinished).mockRejectedValueOnce(new NotFoundError("No journal."));
    expect(await bringUnfinishedSeries(2030)).toEqual({ error: "No journal." });
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(bringUnfinishedSeries(2027)).rejects.toThrow("redirect");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
