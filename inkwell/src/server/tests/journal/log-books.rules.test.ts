import { describe, expect, it } from "vitest";
import { readCovers, readToLog } from "@/server/journal/log-books.rules";
import type { LogRead } from "@/types/journal.type";

const read = (startedAt: string | null, endedAt: string | null, fields: Partial<LogRead> = {}): LogRead => ({
  startedAt: startedAt ? new Date(startedAt) : null,
  startedAtPrecision: "DAY",
  endedAt: endedAt ? new Date(endedAt) : null,
  endedAtPrecision: "DAY",
  outcome: endedAt ? "FINISHED" : null,
  ...fields,
});
const covered = (one: LogRead, days: string[]) => days.map((day) => readCovers(one, new Date(day)));

describe("readCovers", () => {
  it("covers from the start to the end, both included", () => {
    const days = ["2026-12-09", "2026-12-10", "2026-12-13", "2026-12-16", "2026-12-17"];
    expect(covered(read("2026-12-10", "2026-12-16"), days)).toEqual([false, true, true, true, false]);
  });

  it("covers every day from the start of an open read on", () => {
    expect(covered(read("2026-12-10", null), ["2026-12-09", "2026-12-10", "2027-03-01"])).toEqual([false, true, true]);
  });

  it("covers only the day known when the other isn't", () => {
    const days = ["2026-12-15", "2026-12-16", "2026-12-17"];
    expect(covered(read(null, "2026-12-16"), days)).toEqual([false, true, false]);
    expect(covered(read("2026-12-16", null, { outcome: "FINISHED" }), days)).toEqual([false, true, false]);
  });

  it("covers nothing with no dates", () => {
    expect(covered(read(null, null), ["2026-12-16"])).toEqual([false]);
    expect(covered(read(null, null, { outcome: "FINISHED" }), ["2026-12-16"])).toEqual([false]);
  });

  it("covers all of a month or a year when that's all that's known", () => {
    const months = read("2026-02-01", "2026-03-01", { startedAtPrecision: "MONTH", endedAtPrecision: "MONTH" });
    expect(covered(months, ["2026-01-31", "2026-02-01", "2026-03-31", "2026-04-01"])).toEqual([false, true, true, false]);
    const year = read(null, "2025-01-01", { endedAtPrecision: "YEAR" });
    expect(covered(year, ["2024-12-31", "2025-06-15", "2025-12-31", "2026-01-01"])).toEqual([false, true, true, false]);
    const started = read("2025-05-01", null, { startedAtPrecision: "MONTH", outcome: "FINISHED" });
    expect(covered(started, ["2025-05-31", "2025-06-01"])).toEqual([true, false]);
  });
});

describe("readToLog", () => {
  const open = read("2026-12-01", null);
  const finished = read("2026-11-01", "2026-11-20");
  const reads = [open, finished];
  const day = new Date("2026-11-10");

  it("is the open read on Reading, and the finished one the day falls in on Finished", () => {
    expect(readToLog("READING", reads, day)).toBe(open);
    expect(readToLog("FINISHED", reads, day)).toBe(finished);
    expect(readToLog("FINISHED", [finished], new Date("2026-11-21"))).toBeUndefined();
  });

  it("is none on the TBR, whatever its earlier reads", () => {
    expect(readToLog("TO_READ", [finished], day)).toBeUndefined();
  });
});
