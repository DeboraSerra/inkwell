import { describe, expect, it } from "vitest";
import { SECTIONS, sectionChoices, shownChallenges, shownSections, withSection } from "@/server/dashboard/sections.rules";

describe("sectionChoices", () => {
  it("shows everything until the reader hides something", () => {
    expect(shownSections(sectionChoices([], []))).toEqual([...SECTIONS]);
  });

  it("skips a stored name that is no longer a section", () => {
    expect(shownSections(sectionChoices(["gone", "goals"], []))).toEqual(SECTIONS.filter((name) => name !== "goals"));
  });

  it("keeps the reader's choice for a locked section, but doesn't show it", () => {
    const choices = sectionChoices([], ["genres"]);
    expect(choices).toContainEqual({ section: "genres", isShown: true, isLocked: true });
    expect(shownSections(choices)).not.toContain("genres");
  });
});

describe("shownChallenges", () => {
  it("has every kind but those hidden", () => {
    expect(shownChallenges(sectionChoices(["challenge:BINGO", "goals"], []))).toEqual(["ALPHABET", "TROPES", "AUTHORS", "GENRES", "CUSTOM"]);
  });

  it("has none when the plan leaves the section out", () => {
    expect(shownChallenges(sectionChoices([], ["challenges"]))).toEqual([]);
  });
});

describe("withSection", () => {
  it("hides a kind of challenge beside the sections, and keeps it hidden", () => {
    expect(withSection(["goals"], "challenge:BINGO", false)).toEqual(["goals", "challenge:BINGO"]);
    expect(withSection(["challenge:BINGO"], "challenges", false)).toEqual(["challenges", "challenge:BINGO"]);
    expect(withSection(["challenges", "challenge:BINGO"], "challenges", true)).toEqual(["challenge:BINGO"]);
  });

  it("hides and shows one section, leaving the others", () => {
    expect(withSection(["goals"], "calendar", false)).toEqual(["calendar", "goals"]);
    expect(withSection(["calendar", "goals"], "goals", true)).toEqual(["calendar"]);
  });

  it("stores a hidden section once, and drops unknown names", () => {
    expect(withSection(["goals", "gone"], "goals", false)).toEqual(["goals"]);
  });
});
