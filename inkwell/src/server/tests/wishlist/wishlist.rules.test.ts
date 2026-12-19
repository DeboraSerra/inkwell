import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isShareToken, ownerDisplayName, SHARE_TOKEN_BYTES, wishlistPath } from "@/server/wishlist/wishlist.rules";

describe("isShareToken", () => {
  it("accepts a token as the service makes them", () => {
    for (let i = 0; i < 20; i++) expect(isShareToken(randomBytes(SHARE_TOKEN_BYTES).toString("base64url"))).toBe(true);
  });

  it.each(["", "short", "a".repeat(31), "a".repeat(33), `${"a".repeat(31)}/`, `${"a".repeat(31)}.`])(
    "refuses %j",
    (value) => {
      expect(isShareToken(value)).toBe(false);
    },
  );
});

describe("wishlistPath", () => {
  it("puts the token after /wishlist/", () => {
    expect(wishlistPath("abc")).toBe("/wishlist/abc");
  });
});

describe("ownerDisplayName", () => {
  it.each([
    ["Ada Lovelace", "ada@example.com", "Ada Lovelace"],
    ["  Ada  ", "ada@example.com", "Ada"],
    [null, "ada.l@example.com", "ada.l"],
    ["   ", "ada@example.com", "ada"],
    [null, "no-at-sign", "no-at-sign"],
  ])("names %j with %j as %j", (name, email, shown) => {
    expect(ownerDisplayName(name, email)).toBe(shown);
  });
});
