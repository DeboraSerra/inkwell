import { beforeEach, expect, it, vi } from "vitest";
import * as model from "@/server/graveyard/grave.model";
import { getGraves, listGraveYears } from "@/server/graveyard/graveyard.service";

vi.mock("@/server/graveyard/grave.model");

const now = new Date("2026-12-28");
const read = (id: string, ended: string | null, percent?: number) => ({
  id,
  startedAt: null,
  startedAtPrecision: "DAY" as const,
  endedAt: ended ? new Date(ended) : null,
  endedAtPrecision: "DAY" as const,
  userBook: { id: `book-${id}`, book: { title: id } },
  sessions: percent === undefined ? [] : [{ percent }],
});

beforeEach(() => vi.resetAllMocks());

it("has a grave for each read given up on, with how far it got", async () => {
  // One book given up on twice has two.
  vi.mocked(model.listGivenUpReads).mockResolvedValue([read("none", null), read("late", "2026-05-02", 99.9), read("early", "2026-02-01")]);
  expect(await getGraves("user-1", 2026, now)).toEqual([
    { id: "early", bookId: "book-early", title: "early", dates: "? – 1 Feb", percent: null },
    { id: "late", bookId: "book-late", title: "late", dates: "? – 2 May", percent: 99 },
    { id: "none", bookId: "book-none", title: "none", dates: null, percent: null },
  ]);
});

it("asks for those with no date only for this year", async () => {
  vi.mocked(model.listGivenUpReads).mockResolvedValue([]);
  for (const year of [2025, 2026, 2027]) await getGraves("user-1", year, now);
  expect(vi.mocked(model.listGivenUpReads).mock.calls).toEqual([
    ["user-1", new Date("2025-01-01"), new Date("2025-12-31"), false],
    ["user-1", new Date("2026-01-01"), new Date("2026-12-31"), true],
    ["user-1", new Date("2027-01-01"), new Date("2027-12-31"), false],
  ]);
});

it("lists each year with a grave once", async () => {
  vi.mocked(model.listGivenUpDates).mockResolvedValue(["2024-01-01", "2026-05-01", "2024-12-31"].map((day) => ({ endedAt: new Date(day) })));
  expect(await listGraveYears("user-1")).toEqual([2024, 2026]);
  expect(model.listGivenUpDates).toHaveBeenCalledWith("user-1");
});
