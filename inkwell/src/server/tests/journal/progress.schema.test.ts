import { describe, expect, it } from "vitest";
import { parseLogChanges, parseLogDay, parseProgress } from "@/server/journal/progress.schema";

const NOW = new Date("2026-12-26T18:00:00Z");
const parse = (fields: Record<string, string>, id: unknown = "ub-1") => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ today: "2026-12-26", ...fields })) data.append(name, value);
  return parseProgress(id, data, NOW);
};
const date = new Date("2026-12-26T00:00:00Z");

describe("parseProgress", () => {
  it.each([
    [{ measure: "PAGE", value: " 120 " }, { value: 120, total: undefined }],
    [{ measure: "PAGE", value: "120", totalPages: "320" }, { value: 120, total: 320 }],
    [{ measure: "PERCENT", value: "45" }, { value: 45, total: undefined }],
    [{ measure: "TIME_LISTENED", hours: "3", minutes: "10" }, { value: 190, total: undefined }],
    [{ measure: "TIME_LISTENED", hours: "3", minutes: "05", audioHours: "10", audioMinutes: "00" }, { value: 185, total: 600 }],
    [{ measure: "TIME_LEFT", hours: "0", minutes: "00" }, { value: 0, total: undefined }],
    [{ measure: "TIME_LEFT", hours: "0", minutes: "0" }, { value: 0, total: undefined }],
    [{ measure: "TIME_LEFT", hours: "1", minutes: "", audioHours: "9" }, { value: 60, total: 540 }],
  ])("reads %j", (fields, entry) => {
    expect(parse(fields)).toEqual({ userBookId: "ub-1", entry: { measure: fields.measure, date, finished: false, ...entry } });
  });

  it.each([
    [{ measure: "PAGE" }, "Enter the page you're on."],
    [{ measure: "PAGE", value: "-3" }, "Enter a whole number."],
    [{ measure: "PAGE", value: "3", totalPages: "0" }, "Enter the book's pages, from 1 to 50000."],
    [{ measure: "PERCENT", value: "101" }, "Enter a percentage from 0 to 100."],
    [{ measure: "TIME_LEFT" }, "Enter the hours, the minutes or both."],
    [{ measure: "TIME_LEFT", hours: "1", minutes: "75" }, "Enter the minutes as 0 to 59."],
    [{ measure: "CHAPTER", value: "3" }, "That request isn't valid."],
  ])("rejects %j", (fields, error) => {
    expect(parse(fields as unknown as Record<string, string>)).toEqual({ error });
  });

  it("needs no position for a finished book, but still checks the length", () => {
    expect(parse({ measure: "PAGE", value: "", totalPages: "351", finished: "1" }).entry).toEqual({
      measure: "PAGE",
      value: undefined,
      total: 351,
      date,
      finished: true,
    });
    expect(parse({ measure: "PAGE", totalPages: "none", finished: "1" }).error).toMatch(/pages/);
  });

  it("rejects a bad book id", () => {
    expect(parse({ measure: "PERCENT", value: "5" }, "")).toEqual({ error: "That request isn't valid." });
  });

  it("takes the reader's day, or the server's when it's missing, bad or in the future", () => {
    const day = (today: string) => parse({ measure: "PERCENT", value: "5", today }).entry?.date;
    expect(day("2026-12-25")).toEqual(new Date("2026-12-25T00:00:00Z"));
    for (const bad of ["", "soon", "2027-05-01", "2026-13-40"]) expect(day(bad)).toEqual(date);
  });
});

describe("parseLogDay", () => {
  const at = new Date("2026-12-26T12:00:00Z");

  it("reads a past day", () => {
    expect(parseLogDay("2026-12-20", at).date).toEqual(new Date("2026-12-20T00:00:00Z"));
  });

  it.each([undefined, 5, "", "2026", "2026-12", "2026-02-31", "2026-13-01", "2027-01-05", "x".repeat(30)])("refuses %j", (day) => {
    const { date, error } = parseLogDay(day, at);
    expect(date).toBeUndefined();
    expect(error).toBeTruthy();
  });
});

describe("parseLogChanges", () => {
  const parse = (changes: unknown, day = "2026-12-20") => parseLogChanges(day, changes, NOW);
  const ids = (count: number) => Array.from({ length: count }, (_, index) => `ub-${index}`);

  it("reads the day and its changes, each book once", () => {
    expect(parse({ added: ["a", "a", "b"], removed: ["c"] })).toEqual({
      date: new Date("2026-12-20T00:00:00Z"),
      changes: { added: ["a", "b"], removed: ["c"] },
    });
  });

  it.each([undefined, null, {}, { added: "a", removed: [] }, { added: [""], removed: [] }, { added: ["a"], removed: ["a"] }, { added: ids(201), removed: [] }])(
    "refuses %j",
    (changes) => {
      expect(parse(changes)).toEqual({ error: "That request isn't valid." });
    },
  );

  it("takes up to 20 changes, and a real day", () => {
    expect(parse({ added: ids(20), removed: [] }).changes?.added).toHaveLength(20);
    expect(parse({ added: ids(20), removed: ["x"] })).toEqual({ error: "Change up to 20 books at a time." });
    expect(parse({ added: ["a"], removed: [] }, "2026-02-31").error).toBeTruthy();
  });
});
