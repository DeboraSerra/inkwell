import { expect, it } from "vitest";
import { cardBooks, cardOf, readingListPageCount } from "@/server/reading-list/reading-list.rules";

it.each([[0, 1], [1, 1], [8, 1], [9, 2], [17, 3]])("puts %i reads on %i cards", (reads, cards) => {
  expect(readingListPageCount(reads)).toBe(cards);
});

it.each([
  [1, 1, 1, 1], [1, 8, 1, 8], [1, 9, 1, 8], [2, 9, 9, 9], [1, 71, 1, 8], [8, 71, 57, 64], [9, 71, 65, 71], [1, 0, 0, 0],
])("has on card %i of %i books those from %i to %i", (card, total, first, last) => {
  expect(cardBooks(card, total)).toEqual({ first, last });
});

it.each([[1, 1], [8, 1], [9, 2], [16, 2], [17, 3]])("has book %i on card %i", (place, card) => {
  expect(cardOf(place)).toBe(card);
});
