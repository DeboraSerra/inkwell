import { expect, it } from "vitest";
import { dummyRating, readingListPageCount } from "@/server/reading-list/reading-list.rules";

it.each([[0, 1], [1, 1], [8, 1], [9, 2], [17, 3]])("puts %i reads on %i cards", (reads, cards) => {
  expect(readingListPageCount(reads)).toBe(cards);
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
