import { describe, expect, it } from "vitest";
import { canBeEdition } from "@/server/books/edition.rules";

describe("canBeEdition", () => {
  it.each([
    [{ isbn13: "9780441013593" }, { isbn13: "9780441013594" }],
    [{ publisher: "Ace" }, { publisher: "Aleph" }],
    [{ language: "en" }, { language: "pt" }],
  ])("tells %o from %o", (a, b) => {
    expect(canBeEdition(a, b)).toBe(false);
  });

  it("goes by what both have, whatever the accents and punctuation", () => {
    expect(canBeEdition({ publisher: "Galera Récord" }, { publisher: "galera record." })).toBe(true);
    expect(canBeEdition({ isbn13: "9780441013593" }, { publisher: "Ace" })).toBe(true);
    expect(canBeEdition({}, {})).toBe(true);
  });
});
