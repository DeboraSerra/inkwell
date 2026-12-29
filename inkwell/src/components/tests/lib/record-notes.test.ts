import { expect, it } from "vitest";
import { waitText } from "@/lib/record-notes";

it.each([
  [1, "1 day"],
  [60, "60 days"],
  [61, "2 months"],
  [700, "22 months"],
  [730, "23 months"],
  [731, "2 years"],
  [1200, "3 years"],
])("tells a wait of %i days as %s", (days, text) => {
  expect(waitText(days)).toBe(text);
});
