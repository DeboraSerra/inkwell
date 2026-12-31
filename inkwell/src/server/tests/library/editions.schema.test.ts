import { describe, expect, it } from "vitest";
import { previewEditionSchema, saveEditionSchema, updateEditionSchema } from "@/server/library/editions.schema";

const add = { mode: "ADD", formats: ["EBOOK"], main: false, keepEdits: true };

describe("saveEditionSchema", () => {
  it("takes an ISBN or a provider's record", () => {
    for (const edition of [{ isbn: "9780441013593" }, { source: "OPEN_LIBRARY", sourceId: "OL1M" }]) {
      expect(saveEditionSchema.safeParse({ userBookId: "ub", edition, change: add }).success).toBe(true);
      expect(previewEditionSchema.safeParse({ userBookId: "ub", edition }).success).toBe(true);
    }
  });

  it.each([
    [{ isbn: "" }, add],
    [{ source: "AMAZON", sourceId: "x" }, add],
    [{ isbn: "9780441013593" }, { ...add, formats: ["SCROLL"] }],
    [{ isbn: "9780441013593" }, { mode: "DELETE" }],
    [{ isbn: "9780441013593" }, { mode: "REPLACE" }],
  ])("refuses %o with %o", (edition, change) => {
    expect(saveEditionSchema.safeParse({ userBookId: "ub", edition, change }).success).toBe(false);
  });
});

it("updateEditionSchema only takes a known language, or none", () => {
  const edition = { userBookId: "ub", bookId: "b", formats: [] };
  expect(updateEditionSchema.safeParse({ ...edition, language: "pt" }).success).toBe(true);
  expect(updateEditionSchema.safeParse({ ...edition, language: null }).success).toBe(true);
  expect(updateEditionSchema.safeParse({ ...edition, language: "xx" }).success).toBe(false);
});
