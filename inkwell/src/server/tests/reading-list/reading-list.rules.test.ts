import { expect, it } from "vitest";
import { cardBooks, dummyRating, readingListPageCount } from "@/server/reading-list/reading-list.rules";

it.each([[0, 1], [1, 1], [8, 1], [9, 2], [17, 3]])("puts %i reads on %i cards", (reads, cards) => {
  expect(readingListPageCount(reads)).toBe(cards);
});

it.each([
  [1, 1, 1, 1], [1, 8, 1, 8], [1, 9, 1, 8], [2, 9, 9, 9], [1, 71, 1, 8], [8, 71, 57, 64], [9, 71, 65, 71], [1, 0, 0, 0],
])("has on card %i of %i books those from %i to %i", (card, total, first, last) => {
  expect(cardBooks(card, total)).toEqual({ first, last });
});

it("makes up a rating that stays the same for a read", () => {
  const ratings = ["r1", "r2", "r3", "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b", ""].map(dummyRating);
  expect(ratings).toEqual(["r1", "r2", "r3", "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b", ""].map(dummyRating));
  for (const rating of ratings) {
    expect(rating).toBeGreaterThanOrEqual(1);
    expect(rating).toBeLessThanOrEqual(10);
  }
  expect(new Set(ratings).size).toBeGreaterThan(1);
});
