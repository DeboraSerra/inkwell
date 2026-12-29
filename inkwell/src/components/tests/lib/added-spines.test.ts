import { expect, it } from "vitest";
import { addedShelves } from "@/lib/added-spines";
import type { AddedYear } from "@/types/stats.type";

const added = (year: number, EBOOK: number, PHYSICAL = 0, AUDIO = 0): AddedYear => ({ year, total: EBOOK + PHYSICAL + AUDIO, formats: { EBOOK, PHYSICAL, AUDIO } });

it("has a spine for each book, by format, and the places of the fullest shelf", () => {
  const { perSpine, places, shelves } = addedShelves([added(2026, 1, 2, 1), added(2025, 1)]);
  expect([perSpine, places]).toEqual([1, 4]);
  expect(shelves.map(({ groups }) => groups)).toEqual([
    [{ format: "EBOOK", count: 1, spines: 1 }, { format: "PHYSICAL", count: 2, spines: 2 }, { format: "AUDIO", count: 1, spines: 1 }],
    [{ format: "EBOOK", count: 1, spines: 1 }],
  ]);
});

it.each([[50, 1], [51, 2], [100, 2], [101, 5], [250, 5], [251, 10], [900, 20]])("with %i on the fullest shelf, a spine is %i", (count, perSpine) => {
  expect(addedShelves([added(2026, count)]).perSpine).toBe(perSpine);
});

it("uses the same scale for every year, with a spine at least for a format that has books", () => {
  const { perSpine, shelves } = addedShelves([added(2026, 2, 1), added(2025, 240)]);
  expect(perSpine).toBe(5);
  expect(shelves.map(({ groups }) => groups.map(({ spines }) => spines))).toEqual([[1, 1], [48]]);
});

it("is empty with no books", () => {
  expect(addedShelves([added(2026, 0)])).toEqual({ perSpine: 1, places: 1, shelves: [{ year: 2026, total: 0, groups: [] }] });
});
