import type { FinishedYear, YearLine } from "@/types/stats.type";

// The notebook's year stands out in ink. The others' colors can be told apart by
// colorblind readers too, and each has a dash of its own.
const OWN = { color: "var(--foreground)" };
const OTHERS = [
  { color: "var(--year-line-1)", dash: "7 4" },
  { color: "var(--year-line-2)", dash: "2 3" },
  { color: "var(--year-line-3)", dash: "10 3 2 3" },
  { color: "var(--year-line-4)", dash: "14 4" },
];
const SHOWN_BEFORE = 3;

// More couldn't be told apart.
export const MOST_YEARS = OTHERS.length + 1;

// The years that can be drawn: with a book in one of their months.
export const drawnYears = (years: readonly FinishedYear[]) => years.filter(({ months }) => months.some((count) => count > 0));

// The years beside the notebook's, each in a place that decides its color and dash, so
// turning one off doesn't change the others'.
export function firstPlaces(years: readonly FinishedYear[], own: number): (number | null)[] {
  const before = drawnYears(years).flatMap(({ year }) => (year < own ? [year] : []));
  const shown = before.sort((a, b) => b - a).slice(0, SHOWN_BEFORE);
  return OTHERS.map((_, index) => shown[index] ?? null);
}

// Turned off when it's on, or else on in the first free place. With none free, nothing changes.
export function togglePlace(places: readonly (number | null)[], year: number): (number | null)[] {
  const at = places.includes(year) ? places.indexOf(year) : places.indexOf(null);
  return places.map((place, index) => {
    if (index !== at) return place;
    return place === year ? null : year;
  });
}

// The lines to draw, the notebook's year last, over the others. `today` is the reader's day.
export function yearLines(years: readonly FinishedYear[], own: number, places: readonly (number | null)[], today: string): YearLine[] {
  const styles = new Map([...places.map((year, index) => [year, OTHERS[index]] as const), [own, OWN]]);
  const isComing = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}` > today.slice(0, 7);
  return drawnYears(years)
    .flatMap(({ year, months }) => {
      const style = styles.get(year);
      return style ? [{ year, counts: months.map((count, index) => (isComing(year, index + 1) ? null : count)), ...style }] : [];
    })
    .sort((a, b) => Number(a.year === own) - Number(b.year === own) || b.year - a.year);
}

// Heights for labels wanted at these, apart enough to be read and no lower than `bottom`.
export function spreadLabels(wanted: readonly number[], gap: number, bottom: number): number[] {
  const order = wanted.map((_, index) => index).sort((a, b) => wanted[a] - wanted[b]);
  const heights = [...wanted];
  order.forEach((index, at) => {
    if (at > 0) heights[index] = Math.max(heights[index], heights[order[at - 1]] + gap);
  });
  order.toReversed().forEach((index, at) => {
    const lowest = bottom - at * gap;
    heights[index] = Math.min(heights[index], lowest);
  });
  return heights;
}
