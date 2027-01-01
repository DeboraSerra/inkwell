import { describe, expect, it } from "vitest";
import { ClosedYearError, hiddenSections, journalChoices, requireOpenYear, SWITCHED_SLUGS, withJournalSection } from "@/server/notebook/notebook.rules";

const now = new Date("2026-12-28");
const unused = { goals: false, tbr: false, series: false, "reading-tracker": false, challenges: false, matrix: false, graveyard: false };

it("leaves out of past years what they never used", () => {
  expect(hiddenSections(2025, unused, now)).toEqual(Object.keys(unused));
  expect(hiddenSections(2025, { ...unused, tbr: true }, now)).toEqual(["goals", "series", "reading-tracker", "challenges", "matrix", "graveyard"]);
});

it("misses only the matrix this year and the next, until it has books to compare", () => {
  for (const year of [2026, 2027]) {
    expect(hiddenSections(year, unused, now)).toEqual(["matrix"]);
    expect(hiddenSections(year, { ...unused, matrix: true }, now)).toEqual([]);
  }
});

it("closes a year once it's over", () => {
  expect(() => requireOpenYear(2026, now)).not.toThrow();
  expect(() => requireOpenYear(2026, new Date("2027-01-01"))).toThrow(ClosedYearError);
});

describe("the sections the reader shows", () => {
  it("has a switch for each one built, on unless it's hidden", () => {
    const choices = journalChoices(["mosaic", "gone"]);
    expect(choices.map(({ slug }) => slug)).toEqual(SWITCHED_SLUGS);
    expect(choices.filter(({ isShown }) => !isShown)).toEqual([{ slug: "mosaic", title: "Reading mosaic", isShown: false }]);
    expect(SWITCHED_SLUGS).not.toContain("reviews");
  });

  it("hides one and shows it again, dropping names no longer there", () => {
    expect(withJournalSection(["mosaic", "gone"], "tbr", false)).toEqual(["tbr", "mosaic"]);
    expect(withJournalSection(["tbr", "mosaic"], "mosaic", true)).toEqual(["tbr"]);
    expect(withJournalSection(["tbr"], "tbr", false)).toEqual(["tbr"]);
  });
});
