import { describe, expect, it } from "vitest";
import { parseGoal, parseGoals } from "@/server/goals/goal.schema";

const now = new Date("2026-12-26T10:00:00Z");
const INVALID = "Enter a whole number from 1 to 1000.";

describe("parseGoal", () => {
  it.each([["1", 1], [" 24 ", 24], ["1000", 1000]])("reads %j", (value, target) => {
    expect(parseGoal("month", 2027, value, now)).toEqual({ goal: { kind: "month", year: 2027, target } });
  });

  it.each(["", "0", "1001", "-3", "2.5", "1e2", "many", "12345", null, undefined, 24, {}])("refuses %j", (value) => {
    expect(parseGoal("year", 2026, value, now)).toEqual({ error: INVALID });
  });

  it.each([["week", 2026], ["year", 2025], ["year", 2028], ["year", "2026"], [undefined, undefined]])(
    "refuses the goal %j of %j",
    (kind, year) => {
      expect(parseGoal(kind, year, "24", now).error).toContain("Reload");
    },
  );

  it("refuses the next year before 20 December", () => {
    expect(parseGoal("year", 2027, "24", new Date("2026-12-19")).error).toContain("Reload");
  });
});

describe("parseGoals", () => {
  it("reads a year's goals, a blank one as none", () => {
    expect(parseGoals(2027, { year: "24", month: " ", day: "10" }, now)).toEqual({
      parsed: { year: 2027, goals: { year: 24, month: null, day: 10 } },
    });
  });

  it("names each bad field", () => {
    expect(parseGoals(2026, { year: "0", month: "2", day: "ten" }, now)).toEqual({
      errors: { year: INVALID, day: INVALID },
    });
  });

  it.each([
    [2026, undefined],
    [2026, { year: "1" }],
    [2026, { year: 1, month: "", day: "" }],
    [2025, { year: "1", month: "", day: "" }],
    ["2026", { year: "1", month: "", day: "" }],
  ])("refuses %j with %j", (year, input) => {
    expect(parseGoals(year, input, now).error).toContain("Reload");
  });
});
