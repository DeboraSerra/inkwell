import { describe, expect, it } from "vitest";
import { dashboardLayout } from "@/lib/dashboard-layout";
import { SECTIONS } from "@/server/dashboard/sections.rules";

const without = (...hidden: string[]) => SECTIONS.filter((section) => !hidden.includes(section));

describe("dashboardLayout", () => {
  it("keeps the usual places when everything shows", () => {
    expect(dashboardLayout(SECTIONS)).toEqual({
      beside: "goals",
      under: "challenges",
      right: ["pages", "calendar"],
      left: ["months", "formats"],
      rest: [
        { section: "genres", isWide: false },
        { section: "authors", isWide: false },
      ],
    });
  });

  it("puts a short section beside the books being read without the goals", () => {
    expect(dashboardLayout(without("goals"))).toEqual({
      beside: "formats",
      under: "challenges",
      right: ["pages", "calendar"],
      left: ["months", "genres"],
      rest: [
        { section: "authors", isWide: true },
      ],
    });
  });

  it("fills the other column when the months or the calendar are hidden", () => {
    expect(dashboardLayout(without("months"))).toMatchObject({ right: ["pages", "calendar"], left: ["formats", "genres"] });
    expect(dashboardLayout(without("calendar"))).toMatchObject({ right: ["pages", "formats"], left: ["months"] });
    expect(dashboardLayout(without("calendar", "pages"))).toMatchObject({ right: ["formats", "genres"], left: ["months"] });
  });

  it("gives the months the whole row rather than only the pages beside them", () => {
    expect(dashboardLayout(["months", "goals", "pages"])).toEqual({
      beside: "goals",
      right: ["pages"],
      left: [],
      rest: [{ section: "months", isWide: true }],
    });
  });

  it("has nothing to place when all are hidden", () => {
    expect(dashboardLayout([])).toEqual({ beside: undefined, right: [], left: [], rest: [] });
  });

  it("places every shown section once, in all combinations", () => {
    for (let mask = 0; mask < 2 ** SECTIONS.length; mask++) {
      const shown = SECTIONS.filter((_, place) => Math.floor(mask / 2 ** place) % 2 === 1);
      const { beside, under, right, left, rest } = dashboardLayout(shown);
      const placed = [...(beside ? [beside] : []), ...(under ? [under] : []), ...right, ...left, ...rest.map(({ section }) => section)];
      expect([...placed].sort()).toEqual([...shown].sort());
    }
  });
});
