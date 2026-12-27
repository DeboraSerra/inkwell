import { describe, expect, it } from "vitest";
import { parseCover } from "@/server/notebook/notebook.schema";

describe("parseCover", () => {
  it("keeps a message on one line", () => {
    expect(parseCover(2026, "  Dragons,\n  mostly ")).toEqual({ cover: { year: 2026, message: "Dragons, mostly" } });
  });

  it.each(["", "   ", "My year in books"])("stores none for %j, the ready-made one", (message) => {
    expect(parseCover(2026, message)).toEqual({ cover: { year: 2026, message: null } });
  });

  it("takes 80 characters and no more", () => {
    expect(parseCover(2026, "a".repeat(80)).cover?.message).toHaveLength(80);
    expect(parseCover(2026, "a".repeat(81))).toEqual({ error: "Use at most 80 characters." });
  });

  it.each([["2026", "Hi"], [2026.5, "Hi"], [0, "Hi"], [2026, null], [2026, "a".repeat(2001)]])("refuses %j with %j", (year, message) => {
    expect(parseCover(year, message).error).toMatch(/couldn't be read/);
  });
});
