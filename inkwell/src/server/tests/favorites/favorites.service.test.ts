import { beforeEach, expect, it, vi } from "vitest";
import { ValidationError } from "@/server/errors";
import { getMonthFavorites, pickMonthBook } from "@/server/favorites/favorites.service";
import * as model from "@/server/favorites/month-pick.model";
import { getFinishedByMonth } from "@/server/stats/stats.service";

vi.mock("@/server/favorites/month-pick.model");
vi.mock("@/server/stats/stats.service");

const book = (readId: string) => ({ readId, id: `book-${readId}`, title: readId, coverUrl: null });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getFinishedByMonth).mockResolvedValue([[book("r1"), book("r2")], [book("r3")]].map((books, index) => ({ month: `2026-0${index + 1}`, books })));
  vi.mocked(model.listFinishedReadsOf).mockResolvedValue([]);
  vi.mocked(model.listMonthPicks).mockResolvedValue([{ month: 2, readId: "r3" }]);
});

it("reads the picks of only this reader's year", async () => {
  expect((await getMonthFavorites("user-1", 2026)).map(({ pick }) => pick?.readId)).toEqual([undefined, "r3"]);
  expect(getFinishedByMonth).toHaveBeenCalledWith("user-1", 2026);
  expect(model.listMonthPicks).toHaveBeenCalledWith("user-1", 2026);
});

it("picks a book of the month, and changes it", async () => {
  await pickMonthBook("user-1", 2026, { month: 1, readId: "r1" });
  await pickMonthBook("user-1", 2026, { month: 1, readId: "r2" });
  expect(vi.mocked(model.saveMonthPick).mock.calls).toEqual([["user-1", 2026, { month: 1, readId: "r1" }], ["user-1", 2026, { month: 1, readId: "r2" }]]);
});

it("refuses one finished in another month, and another reader's", async () => {
  for (const readId of ["r3", "someone-else"]) await expect(pickMonthBook("user-1", 2026, { month: 1, readId })).rejects.toThrow(ValidationError);
  await expect(pickMonthBook("user-1", 2026, { month: 12, readId: "r1" })).rejects.toThrow(ValidationError);
  expect(model.saveMonthPick).not.toHaveBeenCalled();
});

it("neither offers a reread nor lets it be picked", async () => {
  vi.mocked(model.listFinishedReadsOf).mockResolvedValue([{ id: "r0", userBookId: "book-r3", endedAt: new Date("2020-01-01") }, { id: "r3", userBookId: "book-r3", endedAt: new Date("2026-02-01") }]);
  expect((await getMonthFavorites("user-1", 2026))[1]).toEqual({ month: 2, pick: null, books: [] });
  expect(model.listFinishedReadsOf).toHaveBeenCalledWith("user-1", ["book-r1", "book-r2", "book-r3"]);
  await expect(pickMonthBook("user-1", 2026, { month: 2, readId: "r3" })).rejects.toThrow(ValidationError);
  expect(model.saveMonthPick).not.toHaveBeenCalled();
});
