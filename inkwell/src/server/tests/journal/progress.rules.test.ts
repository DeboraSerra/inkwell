import { describe, expect, it } from "vitest";
import {
  measuresFor,
  percentAt,
  positionIn,
  readingDays,
  shownPercent,
  startingMeasure,
} from "@/server/journal/progress.rules";
import type { SessionPosition, TrackedBook } from "@/types/journal.type";

const book = (fields: Partial<TrackedBook> = {}): TrackedBook => ({
  id: "ub-1",
  title: "Dune",
  formats: ["EBOOK"],
  pageCount: 320,
  audioMinutes: null,
  trackBy: null,
  progress: null,
  lastReadOn: null,
  ...fields,
});

describe("measuresFor", () => {
  it.each([
    [["EBOOK"], ["PAGE", "PERCENT"]],
    [["AUDIO"], ["PERCENT", "TIME_LISTENED", "TIME_LEFT"]],
    [["PHYSICAL", "AUDIO"], ["PAGE", "PERCENT", "TIME_LISTENED", "TIME_LEFT"]],
    [[], ["PAGE", "PERCENT", "TIME_LISTENED", "TIME_LEFT"]],
  ] as const)("offers %j what suits it", (formats, measures) => {
    expect(measuresFor(formats)).toEqual(measures);
  });
});

describe("startingMeasure", () => {
  it("is the way the book was tracked last, unless its formats no longer have it", () => {
    expect(startingMeasure(book({ formats: ["EBOOK", "AUDIO"], audioMinutes: 600, trackBy: "TIME_LISTENED" }))).toBe("TIME_LISTENED");
    expect(startingMeasure(book({ trackBy: "PERCENT" }))).toBe("PERCENT");
    expect(startingMeasure(book({ trackBy: "TIME_LEFT" }))).toBe("PAGE");
  });

  it("is otherwise the first whose length is known, or a percentage", () => {
    expect(startingMeasure(book())).toBe("PAGE");
    expect(startingMeasure(book({ formats: ["EBOOK", "AUDIO"], pageCount: null, audioMinutes: 600 }))).toBe("TIME_LISTENED");
    expect(startingMeasure(book({ pageCount: null }))).toBe("PERCENT");
  });
});

describe("percentAt and positionIn", () => {
  it.each([
    ["PAGE", 80, 320, 25],
    ["PERCENT", 25, null, 25],
    ["TIME_LISTENED", 150, 600, 25],
    ["TIME_LEFT", 450, 600, 25],
  ] as const)("%s %i of %s is %i%%, and back", (measure, value, total, percent) => {
    expect(percentAt(measure, value, total)).toBe(percent);
    expect(positionIn(measure, percent, total)).toBe(value);
  });

  it("gives back every page and minute as it was typed", () => {
    for (let left = 0; left <= 613; left++) expect(positionIn("TIME_LEFT", percentAt("TIME_LEFT", left, 613), 613)).toBe(left);
    for (let page = 0; page <= 317; page++) expect(positionIn("PAGE", percentAt("PAGE", page, 317), 317)).toBe(page);
  });

  it("has no position without a length", () => {
    expect(positionIn("PAGE", 25, null)).toBeUndefined();
  });
});

describe("shownPercent", () => {
  it("shows 100% only when it's all read", () => {
    expect([shownPercent(37.5), shownPercent(99.7), shownPercent(100)]).toEqual([37, 99, 100]);
  });

  it("keeps the whole number typed as pages, which can fall a hair short", () => {
    expect(shownPercent(percentAt("PAGE", 29, 100))).toBe(29);
  });
});

describe("readingDays", () => {
  const at = (day: string, hour: number, percent: number, readThroughId: string | null = "r1"): SessionPosition => ({
    readThroughId,
    date: new Date(`2026-12-${day}T00:00:00Z`),
    percent,
    createdAt: new Date(Date.UTC(2026, 11, Number(day), hour)),
  });
  const days = (sessions: SessionPosition[]) =>
    readingDays(sessions).map(({ date, percent }) => [date.toISOString().slice(8, 10), percent]);

  it("is what each day added, newest first, whatever order they come in", () => {
    expect(days([at("05", 9, 60), at("01", 9, 10), at("01", 20, 25)])).toEqual([
      ["05", 35],
      ["01", 25],
    ]);
  });

  it("counts a correction back as nothing read, and goes on from there", () => {
    expect(days([at("01", 9, 50), at("02", 9, 40), at("03", 9, 45)])).toEqual([
      ["03", 5],
      ["02", null],
      ["01", 50],
    ]);
  });

  it("rounds each book's day down before adding them up", () => {
    expect(days([at("01", 9, 20.6, "a"), at("01", 10, 5.5, "b"), at("02", 9, 31.2, "a")])).toEqual([
      ["02", 10],
      ["01", 25],
    ]);
  });

  it("tells less than 1% from no progress, alone or beside another book", () => {
    expect(days([at("01", 9, 0.4, "a"), at("02", 9, 0.4, "a"), at("02", 10, 0, "b"), at("03", 9, 0.4, "a"), at("03", 10, 7, "b")])).toEqual([
      ["03", 7],
      ["02", null],
      ["01", 0],
    ]);
  });

  it("starts a reread from zero, adding up a day that had both", () => {
    expect(days([at("01", 9, 80), at("02", 9, 100), at("02", 20, 5, "r2"), at("03", 9, 15, "r2")])).toEqual([
      ["03", 10],
      ["02", 25],
      ["01", 80],
    ]);
  });
});
