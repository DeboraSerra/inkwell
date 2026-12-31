import { describe, expect, it } from "vitest";
import { cleanLanguage, LANGUAGE_NAMES } from "@/server/books/language.rules";

describe("cleanLanguage", () => {
  it.each([
    ["por", "pt"],
    ["pt-BR", "pt"],
    ["EN", "en"],
    ["fre", "fr"],
    ["zh_TW", "zh"],
  ])("knows %s", (value, code) => {
    expect(cleanLanguage(value)).toBe(code);
    expect(LANGUAGE_NAMES.has(code)).toBe(true);
  });

  it.each([undefined, null, 5, "", "und", "klingon", "x".repeat(50), "constructor"])("drops %s", (value) => {
    expect(cleanLanguage(value)).toBeUndefined();
  });
});
