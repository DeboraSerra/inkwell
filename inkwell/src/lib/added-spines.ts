import { BookFormat } from "@/generated/prisma/enums";
import type { AddedShelf, AddedYear } from "@/types/stats.type";

// From the left of a shelf.
export const SHELF_FORMATS = [BookFormat.EBOOK, BookFormat.PHYSICAL, BookFormat.AUDIO];

// More on one shelf would be too thin to tell apart.
const MOST_SPINES = 50;
const STEPS = [1, 2, 5];

// How many books a spine stands for: the fewest of 1, 2, 5, 10, 20, 50… that fit.
export function booksPerSpine(most: number, places = MOST_SPINES) {
  for (let power = 1; ; power *= 10) {
    const step = STEPS.find((one) => most <= one * power * places);
    if (step) return step * power;
  }
}

// The spines on each year's shelf, on the same scale so they can be compared, and how many
// places the fullest one has. A format with any books has at least a spine.
export function addedShelves(years: readonly AddedYear[]): { perSpine: number; places: number; shelves: AddedShelf[] } {
  const counted = years.map(({ formats }) => SHELF_FORMATS.reduce((sum, format) => sum + formats[format], 0));
  const perSpine = booksPerSpine(Math.max(0, ...counted));
  const shelves = years.map(({ year, total, formats }) => ({
    year,
    total,
    groups: SHELF_FORMATS.map((format) => ({ format, count: formats[format], spines: Math.ceil(formats[format] / perSpine) })).filter(({ count }) => count > 0),
  }));
  const places = shelves.map(({ groups }) => groups.reduce((sum, { spines }) => sum + spines, 0));
  return { perSpine, places: Math.max(1, ...places), shelves };
}
