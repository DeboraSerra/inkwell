import { describe, expect, it } from "vitest";
import { SERIES_BOOKS_MAX, SERIES_NAME_MAX } from "@/server/series/series.rules";
import { parseSeries } from "@/server/series/series.schema";

describe("parseSeries", () => {
  it("reads what was typed, the name on one line", () => {
    expect(parseSeries({ name: "  Harry\n  Potter ", bookCount: " 7 " })).toEqual({ series: { name: "Harry Potter", bookCount: 7 } });
    expect(parseSeries({ name: "a".repeat(SERIES_NAME_MAX), bookCount: String(SERIES_BOOKS_MAX) }).series).toBeTruthy();
  });

  it.each<[string, { name: string; bookCount: string }]>([
    ["name", { name: "  ", bookCount: "7" }],
    ["name", { name: "a".repeat(SERIES_NAME_MAX + 1), bookCount: "7" }],
    ...["", "0", "-1", "2.5", "seven", "1e1", String(SERIES_BOOKS_MAX + 1)].map((bookCount): [string, { name: string; bookCount: string }] => ["bookCount", { name: "Harry Potter", bookCount }]),
  ])("says the %s is wrong in %o", (field, value) => {
    const parsed = parseSeries(value);
    expect(parsed).toMatchObject({ field });
    expect(parsed.error).toBeTruthy();
    expect(parsed.series).toBeUndefined();
  });

  it.each([null, "Harry Potter", {}, { name: "Harry Potter" }, { name: ["a"], bookCount: "7" }, { name: "a", bookCount: 7 }])("refuses %o", (value) => {
    expect(parseSeries(value).error).toMatch(/Reload/);
  });
});
