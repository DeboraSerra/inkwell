import { expect, it } from "vitest";
import type { BookFormat } from "@/generated/prisma/enums";
import { countedFormats, inOrder, knownFormats } from "@/server/reviews/formats-read.rules";

const chosen = (...formatsRead: BookFormat[]) => ({ formatsRead });

it.each<[string, { formatsRead: BookFormat[] } | null, BookFormat[], BookFormat[], BookFormat[]]>([
  ["the one chosen of two owned", chosen("AUDIO"), ["EBOOK", "AUDIO"], ["AUDIO"], ["AUDIO"]],
  ["two", chosen("EBOOK", "AUDIO"), ["EBOOK"], ["EBOOK", "AUDIO"], ["EBOOK", "AUDIO"]],
  ["a borrowed copy", chosen("PHYSICAL"), [], ["PHYSICAL"], ["PHYSICAL"]],
  ["the only one owned with no review", null, ["PHYSICAL"], ["PHYSICAL"], ["PHYSICAL"]],
  ["the ones owned with none chosen", chosen(), ["EBOOK", "AUDIO"], ["EBOOK", "AUDIO"], []],
  ["none when none is owned or chosen", null, [], [], []],
])("counts a read in %s", (_, review, owned, counted, known) => {
  expect(countedFormats(review, owned)).toEqual(counted);
  expect(knownFormats(review, owned)).toEqual(known);
});

it("keeps each once, in the same order", () => {
  expect(inOrder(["AUDIO", "EBOOK", "AUDIO"])).toEqual(["EBOOK", "AUDIO"]);
});
