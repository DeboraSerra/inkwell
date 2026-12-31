import { describe, expect, it } from "vitest";
import { detailsAfter, earliestStart, mergedEntry, mergedState, repeatedReads } from "@/server/library/merge.rules";
import type { MergedRead, MergingEntry } from "@/types/library.type";

const day = (value: string) => new Date(`${value}T00:00:00Z`);
const read = (outcome: MergedRead["outcome"], ended?: string, started?: string): MergedRead => ({
  outcome,
  startedAt: started ? day(started) : null,
  startedAtPrecision: "DAY",
  endedAt: ended ? day(ended) : null,
  endedAtPrecision: "DAY",
});
const entry = (overrides: Partial<MergingEntry> = {}): MergingEntry => ({
  status: "TO_READ",
  formats: ["EBOOK"],
  authors: [],
  authorSearch: "",
  pageCount: null,
  coverUrl: null,
  publisher: null,
  acquiredAt: null,
  acquiredAtPrecision: "DAY",
  audioMinutes: null,
  trackBy: null,
  hearted: false,
  genreId: null,
  genreEdited: false,
  tropeId: null,
  tropeEdited: false,
  tags: [],
  tagsEdited: false,
  tagSearch: "",
  readThroughs: [],
  ...overrides,
});

describe("mergedState", () => {
  it.each([
    ["TO_READ", "READING", "READING"],
    ["READING", "FINISHED", "READING"],
    ["TO_READ", "FINISHED", "FINISHED"],
    ["DNF", "WISHLIST", "DNF"],
  ] as const)("%s and %s make %s", (a, b, status) => {
    expect(mergedState(entry({ status: a }), entry({ status: b })).status).toBe(status);
    expect(mergedState(entry({ status: b }), entry({ status: a })).status).toBe(status);
  });

  it("goes by the last read that ended", () => {
    const finished = entry({ status: "FINISHED", readThroughs: [read("FINISHED", "2024-01-01")] });
    const dnf = entry({ status: "DNF", readThroughs: [read("DNF", "2025-01-01")] });
    expect(mergedState(finished, dnf).status).toBe("DNF");
    expect(mergedState(dnf, finished).status).toBe("DNF");
  });

  it("is on the Wishlist only when neither is owned", () => {
    const wished = entry({ status: "WISHLIST", formats: [] });
    expect(mergedState(wished, wished)).toEqual({ status: "WISHLIST", formats: [] });
    expect(mergedState(wished, entry())).toEqual({ status: "TO_READ", formats: ["EBOOK"] });
  });
});

describe("the reader's own details", () => {
  const mine = { authors: ["A"], authorSearch: " a|", pageCount: 10, coverUrl: null, publisher: "P" };
  const theirs = { authors: [], authorSearch: "", pageCount: 20, coverUrl: "c", publisher: null };

  it("keeps theirs over the other entry's, or takes them off", () => {
    expect(detailsAfter(mine, true, theirs)).toEqual({ ...mine, coverUrl: "c" });
    expect(detailsAfter(mine, false, theirs)).toEqual(theirs);
    expect(detailsAfter(mine, false)).toEqual({ authors: [], authorSearch: "", pageCount: null, coverUrl: null, publisher: null });
  });
});

describe("mergedEntry", () => {
  it("keeps the earliest acquired date and what only one of them has", () => {
    const keep = entry({ acquiredAt: day("2024-01-01"), genreId: "g1", tags: ["old"], tagsEdited: true });
    const drop = entry({ acquiredAt: day("2020-01-01"), genreId: "g2", genreEdited: true, tags: ["x"], tagsEdited: true, audioMinutes: 60, hearted: true });
    expect(mergedEntry(keep, drop, false)).toMatchObject({
      acquiredAt: day("2020-01-01"),
      genreId: "g2",
      genreEdited: true,
      tags: ["old"],
      audioMinutes: 60,
      hearted: true,
    });
  });
});

it("repeatedReads counts reads that ended the same way on the same day", () => {
  const finished = read("FINISHED", "2024-01-01");
  expect(repeatedReads([finished], [finished, read("DNF", "2024-01-01"), read("FINISHED"), read(null)])).toBe(1);
  expect(repeatedReads([read("FINISHED")], [read("FINISHED")])).toBe(0);
});

it("earliestStart takes the first known start", () => {
  const early = read(null, undefined, "2024-01-01");
  const late = read(null, undefined, "2024-02-01");
  expect(earliestStart(late, early).startedAt).toEqual(early.startedAt);
  expect(earliestStart(early, read(null)).startedAt).toEqual(early.startedAt);
  expect(earliestStart(read(null), late).startedAt).toEqual(late.startedAt);
});
