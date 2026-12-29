import type { FinishedYear, YearSpine } from "@/types/stats.type";

// The notebook's year is in ink. The others' colors can be told apart by colorblind
// readers too. The heights differ as books' do.
const OWN = { color: "var(--foreground)", writing: "var(--background)", height: 100 };
const OTHERS = [
  { color: "var(--year-spine-1)", writing: "var(--year-writing-1)", height: 90 },
  { color: "var(--year-spine-2)", writing: "var(--year-writing-2)", height: 96 },
  { color: "var(--year-spine-3)", writing: "var(--year-writing-3)", height: 86 },
  { color: "var(--year-spine-4)", writing: "var(--year-writing-4)", height: 93 },
];

// Where the books with only a year known are.
export const UNDATED = "Sometime in the year";

// The years a notebook compares, the latest first: its own and up to four before it (five
// in all, as asked by the user), each with a finished book.
export function comparedYears(years: readonly FinishedYear[], own: number): FinishedYear[] {
  const found = years.filter(({ year, months, undated }) => year <= own && (undated > 0 || months.some((count) => count > 0))).sort((a, b) => b.year - a.year);
  return [...found.filter(({ year }) => year === own), ...found.filter(({ year }) => year < own).slice(0, OTHERS.length)];
}

// The years on the shelves, without those turned off, which keep their color for when
// they're back. `today` is the reader's day.
export function yearSpines(years: readonly FinishedYear[], own: number, off: readonly number[], today: string): YearSpine[] {
  const compared = comparedYears(years, own);
  const others = compared.filter(({ year }) => year < own);
  const isComing = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}` > today.slice(0, 7);
  return compared
    .map((one) => ({
      year: one.year,
      undated: one.undated,
      counts: one.months.map((count, index) => (isComing(one.year, index + 1) ? null : count)),
      ...(one.year === own ? OWN : OTHERS[others.indexOf(one)]),
    }))
    .filter(({ year }) => !off.includes(year));
}

// How much each book after the first thickens a spine, in CSS: as much as fits in the
// fullest month, whose spines are all at least `thinnest` wide, and leaves the one with the
// most books no wider than `thickest`. The same for every month, so they can be compared.
export function perBook(spines: readonly YearSpine[], thinnest: string, thickest: string, most: string): string {
  const fits = Array.from({ length: 12 }, (_, month) => {
    const counts = spines.flatMap(({ counts }) => counts[month] || []);
    const more = counts.reduce((sum, count) => sum + count - 1, 0);
    return more > 0 ? `(100% - ${counts.length} * ${thinnest}) / ${more}` : "";
  });
  const highest = Math.max(1, ...spines.flatMap(({ counts }) => counts.map((count) => count ?? 0)));
  const limit = highest > 1 ? [`(${thickest} - ${thinnest}) / ${highest - 1}`] : [];
  return `min(${[most, ...limit, ...new Set(fits.filter(Boolean))].join(", ")})`;
}
