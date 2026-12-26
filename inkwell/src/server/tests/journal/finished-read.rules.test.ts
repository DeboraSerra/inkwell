import { describe, expect, it } from "vitest";
import type { DatePrecision } from "@/generated/prisma/enums";
import { finishedReadOn } from "@/server/journal/finished-read.rules";

const read = (id: string, endedAt: string | null, endedAtPrecision: DatePrecision = "DAY") => ({
  id,
  endedAt: endedAt ? new Date(endedAt) : null,
  endedAtPrecision,
});
const on = (reads: ReturnType<typeof read>[], day: string) => finishedReadOn(reads, new Date(day))?.id;

describe("finishedReadOn", () => {
  it("takes days up to the one it was finished on", () => {
    const reads = [read("a", "2026-12-16")];
    expect([on(reads, "2026-12-01"), on(reads, "2026-12-16"), on(reads, "2026-12-17")]).toEqual(["a", "a", undefined]);
  });

  it("picks the read a day falls in, whatever their order", () => {
    const reads = [read("second", "2026-12-16"), read("first", "2025-10-12")];
    expect([on(reads, "2025-10-01"), on(reads, "2025-10-13")]).toEqual(["first", "second"]);
  });

  it("takes the whole month or year when that's all that's known", () => {
    expect(on([read("m", "2026-02-01", "MONTH")], "2026-02-28")).toBe("m");
    expect(on([read("m", "2026-02-01", "MONTH")], "2026-03-01")).toBeUndefined();
    expect(on([read("y", "2025-01-01", "YEAR")], "2025-12-31")).toBe("y");
  });

  it("takes any day the others don't with no end date", () => {
    const reads = [read("unknown", null), read("a", "2026-12-16")];
    expect([on(reads, "2026-12-10"), on(reads, "2026-12-20")]).toEqual(["a", "unknown"]);
    expect(on([], "2026-12-10")).toBeUndefined();
  });
});
