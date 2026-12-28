import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError, ValidationError } from "@/server/errors";
import { addSeries, editSeries, removeSeries } from "@/server/series/series.controller";
import * as service from "@/server/series/series.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/series/series.service");

const ID = "0b9b7b0e-6c1e-4d57-9f0e-0a6f3d1f7a11";
const typed = { name: "Harry Potter", bookCount: "7" };
const series = { name: "Harry Potter", bookCount: 7 };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("the series tracker's actions", () => {
  it("save for the signed-in reader, refresh the journal and say the page", async () => {
    vi.mocked(service.addSeries).mockResolvedValue(2);
    vi.mocked(service.editSeries).mockResolvedValue(1);
    expect(await addSeries(2026, typed)).toEqual({ page: 2 });
    expect(await editSeries(ID, typed)).toEqual({ page: 1 });
    expect(await removeSeries(ID)).toEqual({});
    expect(service.addSeries).toHaveBeenCalledWith("user-1", 2026, series);
    expect(service.editSeries).toHaveBeenCalledWith("user-1", ID, series);
    expect(service.removeSeries).toHaveBeenCalledWith("user-1", ID);
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });

  it("refuse what isn't a year, an id or a series", async () => {
    for (const year of ["2026", 20.5, null]) expect((await addSeries(year, typed)).error).toBeTruthy();
    for (const id of ["s1", null, { not: "" }]) {
      expect((await editSeries(id, typed)).error).toBeTruthy();
      expect((await removeSeries(id)).error).toBeTruthy();
    }
    expect(await addSeries(2026, { ...typed, name: "" })).toMatchObject({ field: "name" });
    expect(await editSeries(ID, { ...typed, bookCount: "0" })).toMatchObject({ field: "bookCount" });
    for (const call of Object.values(service)) expect(call).not.toHaveBeenCalled();
  });

  it("refuse anyone signed out", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(addSeries(2026, typed)).rejects.toThrow("redirect");
    await expect(editSeries(ID, typed)).rejects.toThrow("redirect");
    await expect(removeSeries(ID)).rejects.toThrow("redirect");
  });

  it("say what the service refused, by the name when it's that, and hide nothing unexpected", async () => {
    vi.mocked(service.addSeries).mockRejectedValueOnce(new ValidationError("Already there.")).mockRejectedValueOnce(new Error("database"));
    vi.mocked(service.editSeries).mockRejectedValue(new NotFoundError("Gone."));
    vi.mocked(service.removeSeries).mockRejectedValueOnce(new NotFoundError("Gone.")).mockRejectedValueOnce(new Error("database"));
    expect(await addSeries(2026, typed)).toEqual({ error: "Already there.", field: "name" });
    await expect(addSeries(2026, typed)).rejects.toThrow("database");
    expect(await editSeries(ID, typed)).toEqual({ error: "Gone." });
    expect(await removeSeries(ID)).toEqual({ error: "Gone." });
    await expect(removeSeries(ID)).rejects.toThrow("database");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
