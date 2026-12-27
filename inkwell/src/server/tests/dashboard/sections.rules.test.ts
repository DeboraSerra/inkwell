import { describe, expect, it } from "vitest";
import { SECTIONS, sectionChoices, shownSections, withSection } from "@/server/dashboard/sections.rules";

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

describe("withSection", () => {
  it("hides and shows one section, leaving the others", () => {
    expect(withSection(["goals"], "calendar", false)).toEqual(["calendar", "goals"]);
    expect(withSection(["calendar", "goals"], "goals", true)).toEqual(["calendar"]);
  });

  it("stores a hidden section once, and drops unknown names", () => {
    expect(withSection(["goals", "gone"], "goals", false)).toEqual(["goals"]);
  });
});
