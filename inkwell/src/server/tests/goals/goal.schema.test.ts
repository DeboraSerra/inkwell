import { describe, expect, it } from "vitest";
import { parseGoal } from "@/server/goals/goal.schema";

describe("parseGoal", () => {
  it.each([["1", 1], [" 24 ", 24], ["1000", 1000]])("reads %j", (value, target) => {
    expect(parseGoal(value)).toEqual({ target });
  });

  it.each(["", "0", "1001", "-3", "2.5", "1e2", "many", "12345", null, undefined, 24, {}])("refuses %j", (value) => {
    expect(parseGoal(value)).toEqual({ error: "Enter a whole number from 1 to 1000." });
  });
});
