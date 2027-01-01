import { parseCustom } from "@/server/challenges/challenge.schema";
import { expect, it } from "vitest";

it("reads a challenge as typed", () => {
  expect(parseCustom({ name: " My  summer ", format: "CHECKLIST", prompts: "By the sea\n\n A gift" })).toEqual({ card: { name: "My summer", format: "CHECKLIST", prompts: ["By the sea", "A gift"] } });
  expect(parseCustom({ name: "n".repeat(40), format: "CHECKLIST", prompts: Array(12).fill("p".repeat(60)).join("\n") }).card?.prompts).toHaveLength(12);
});

it.each([
  [{ name: "  ", format: "CHECKLIST", prompts: "A gift" }, "name", "Enter a name."],
  [{ name: "n".repeat(41), format: "CHECKLIST", prompts: "A gift" }, "name", "at most 40"],
  [{ name: "Summer", format: "CHECKLIST", prompts: " \n " }, "prompts", "at least one"],
  [{ name: "Summer", format: "CHECKLIST", prompts: Array(13).fill("A gift").join("\n") }, "prompts", "You have 13."],
  [{ name: "Summer", format: "CHECKLIST", prompts: `A gift\n${"p".repeat(61)}` }, "prompts", "Prompt 2 is too long."],
])("says what's wrong with %j", (typed, field, error) => {
  const result = parseCustom(typed);
  expect(result.card).toBeUndefined();
  expect(result.field).toBe(field);
  expect(result.error).toContain(error);
});

it.each([undefined, null, "x", {}, { name: 1, prompts: "a" }, { name: "a", format: "CHECKLIST", prompts: ["a"] }, { name: "a", format: "SPIRAL", prompts: "a" }, { name: "a", format: "CHECKLIST", prompts: "p".repeat(20_001) }])("refuses what no form sends: %#", (value) => {
  expect(parseCustom(value)).toEqual({ error: "That challenge couldn't be read. Reload the page and try again." });
});
