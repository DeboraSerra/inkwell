import { describe, expect, it } from "vitest";
import { graveDates, graveyardPageCount, sortGraves } from "@/server/graveyard/graveyard.rules";
import type { GraveDates } from "@/types/graveyard.type";

type Precision = GraveDates["endedAtPrecision"];
const dates = (started: string | null, ended: string | null, startedAtPrecision: Precision = "DAY", endedAtPrecision: Precision = "DAY"): GraveDates => ({
  startedAt: started ? new Date(started) : null,
  startedAtPrecision,
  endedAt: ended ? new Date(ended) : null,
  endedAtPrecision,
});

it.each([[0, 1], [1, 1], [6, 1], [7, 2], [13, 3]])("puts %i graves on %i pages", (graves, pages) => {
  expect(graveyardPageCount(graves)).toBe(pages);
});

it("sorts by the day given up, a month at its end, a year after it, and none last", () => {
  const none = dates(null, null);
  const year = dates(null, "2026-01-01", "DAY", "YEAR");
  const lastDay = dates(null, "2026-12-31");
  const february = dates(null, "2026-02-01", "DAY", "MONTH");
  const lateFebruary = dates(null, "2026-02-28");
  const march = dates(null, "2026-03-01");
  expect(sortGraves([none, year, march, february, lastDay, lateFebruary])).toEqual([lateFebruary, february, march, lastDay, year, none]);
});

describe("graveDates", () => {
  it.each<[string, GraveDates, string | null]>([
    ["both days", dates("2026-01-03", "2026-01-20"), "3 Jan – 20 Jan"],
    ["one day", dates("2026-01-03", "2026-01-03"), "3 Jan"],
    ["a start the year before", dates("2025-12-28", "2026-03-13"), "28 Dec 25 – 13 Mar"],
    ["months", dates("2026-03-01", "2026-04-01", "MONTH", "MONTH"), "Mar – Apr"],
    ["a year alone", dates("2026-01-01", "2026-01-01", "YEAR", "YEAR"), "2026"],
    ["no start", dates(null, "2026-09-30"), "? – 30 Sep"],
    ["no end", dates("2024-09-30", null), "30 Sep 24 – ?"],
    ["nothing", dates(null, null), null],
  ])("writes %s", (_, read, text) => {
    expect(graveDates(read, 2026)).toBe(text);
  });
});
