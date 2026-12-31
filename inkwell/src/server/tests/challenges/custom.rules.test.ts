import { CUSTOM_LIMITS, canStartCustom, customPrompts, limitLines, onOneLine, promptsProblem } from "@/server/challenges/custom.rules";
import { describe, expect, it } from "vitest";

it("reads a prompt from each line, without blank ones or spare spaces", () => {
  expect(customPrompts("  By the  sea \r\n\n\tA gift\r A gift\n   ")).toEqual(["By the sea", "A gift", "A gift"]);
  expect(customPrompts("")).toEqual([]);
});

it("puts a text on one line", () => {
  expect(onOneLine(" My\n summer ")).toBe("My summer");
});

describe("limitLines", () => {
  const lines = (count: number) => Array.from({ length: count }, (_, index) => `Prompt ${index}`).join("\n");

  it("takes what fits", () => {
    expect(limitLines(lines(12), lines(11), 12)).toBe(lines(12));
    expect(limitLines(`${lines(12)}x`, lines(12), 12)).toBe(`${lines(12)}x`);
  });

  it("refuses one line more, wherever it's typed", () => {
    expect(limitLines(`${lines(12)}\n`, lines(12), 12)).toBe(lines(12));
    expect(limitLines(`\n${lines(12)}`, lines(12), 12)).toBe(lines(12));
  });

  it("keeps the first of a longer list, without its blank lines", () => {
    expect(limitLines(lines(15), "", 12)).toBe(lines(12));
    expect(limitLines(lines(12).replaceAll("\n", "\n\n"), "", 12)).toBe(lines(12));
  });

  it("lets a list for a bigger format be cut down", () => {
    expect(limitLines(lines(20), lines(24), 12)).toBe(lines(20));
    expect(limitLines(`${lines(24)}\n`, lines(24), 12)).toBe(lines(24));
  });
});

it("says why prompts can't be on a format's card", () => {
  const some = (count: number, prompt = "A gift") => Array.from({ length: count }, () => prompt);
  expect(promptsProblem([], "TAGS")).toBe("Write at least one prompt.");
  expect(promptsProblem(some(11), "TAGS")).toBe("This format takes 10 prompts. You have 11.");
  expect(promptsProblem(["A gift", "x".repeat(25)], "STAMPS")).toBe("Prompt 2 is too long. Use at most 24 characters.");
  expect(promptsProblem(some(23), "BINGO")).toBe("A bingo needs 24 prompts. You have 23.");
  for (const [format, { prompts, length }] of Object.entries(CUSTOM_LIMITS)) {
    expect(promptsProblem(some(prompts, "x".repeat(length)), format as keyof typeof CUSTOM_LIMITS)).toBeUndefined();
  }
});

it("allows another once those of the year are full, up to ten", () => {
  const custom = (isFull: boolean) => ({ kind: "CUSTOM" as const, squares: [{ place: 1, asks: "A gift", read: isFull ? { id: "r", bookId: "b", title: "Emma", coverUrl: null } : null }] });
  expect(canStartCustom([])).toBe(true);
  expect(canStartCustom([{ ...custom(false), kind: "BINGO" }])).toBe(true);
  expect(canStartCustom([custom(true)])).toBe(true);
  expect(canStartCustom([custom(true), custom(false)])).toBe(false);
  expect(canStartCustom(Array.from({ length: 10 }, () => custom(true)))).toBe(false);
});
