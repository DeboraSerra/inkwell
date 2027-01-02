import { expect, it } from "vitest";
import { reviewLength } from "@/server/reviews/review.rules";

it.each([
  ["pages", ["EBOOK" as const], 532, null, "532 pages"],
  ["one page", [], 1, null, "1 page"],
  ["pages of a book also owned as audio", ["AUDIO" as const, "EBOOK" as const], 532, 750, "532 pages"],
  ["the length of one only owned as audio", ["AUDIO" as const], 532, 750, "12 h 30 min"],
  ["pages of an audiobook with no length", ["AUDIO" as const], 532, null, "532 pages"],
  ["a length when there are no pages", ["PHYSICAL" as const], null, 45, "45 min"],
  ["nothing when neither is known", ["EBOOK" as const], null, null, null],
])("says %s", (_, formats, pageCount, audioMinutes, expected) => {
  expect(reviewLength({ formats, pageCount, audioMinutes })).toBe(expected);
});
