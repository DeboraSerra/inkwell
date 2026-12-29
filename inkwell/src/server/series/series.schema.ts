import { z } from "zod";
import type { NewSeries, SaveSeriesResult, SeriesDetails, SquareChoice } from "@/types/series.type";
import { lastSquare, SERIES_BOOKS_MAX, SERIES_NAME_MAX } from "./series.rules";

const INVALID_REQUEST = "That series couldn't be read. Reload the page and try again.";

export const yearInput = z.number().int().min(1).max(9999);
export const seriesIdInput = z.uuid();
// Far above the limits, so what's refused here isn't something typed.
const input = z.object({ name: z.string().max(2000), bookCount: z.string().max(100) });

const isRepeated = (values: readonly unknown[]) => new Set(values).size < values.length;

const choicesInput = z
  .array(z.object({ square: z.number().int().min(1).max(SERIES_BOOKS_MAX), bookId: z.uuid() }))
  .max(SERIES_BOOKS_MAX)
  .refine((choices) => !isRepeated(choices.map(({ square }) => square)) && !isRepeated(choices.map(({ bookId }) => bookId)));

// Which book is in each square, or undefined when it can't be.
export const parseChoices = (value: unknown): SquareChoice[] | undefined => choicesInput.safeParse(value).data;

// A series as typed, its name on one line.
export function parseSeries(value: unknown): { series?: SeriesDetails } & Pick<SaveSeriesResult, "error" | "field"> {
  const parsed = input.safeParse(value);
  if (!parsed.success) return { error: INVALID_REQUEST };
  const name = parsed.data.name.replaceAll(/\s+/g, " ").trim();
  if (!name) return { error: "Enter the series' name.", field: "name" };
  if (name.length > SERIES_NAME_MAX) return { error: `Use at most ${SERIES_NAME_MAX} characters.`, field: "name" };
  const typed = parsed.data.bookCount.trim();
  const bookCount = /^\d{1,3}$/.test(typed) ? Number(typed) : 0;
  if (bookCount < 1 || bookCount > SERIES_BOOKS_MAX)
    return { error: `Enter a whole number from 1 to ${SERIES_BOOKS_MAX}.`, field: "bookCount" };
  return { series: { name, bookCount } };
}

const newInput = input.extend({ books: choicesInput });

// A new series with the books chosen for it. The number of books is optional once
// there are some, and never less than they need.
export function parseNewSeries(value: unknown): { series?: NewSeries } & Pick<SaveSeriesResult, "error" | "field"> {
  const parsed = newInput.safeParse(value);
  if (!parsed.success) return { error: INVALID_REQUEST };
  const { name, bookCount, books } = parsed.data;
  const last = lastSquare(books);
  const isBlank = bookCount.trim() === "";
  const { series, ...refused } = parseSeries({ name, bookCount: isBlank && last ? String(last) : bookCount });
  if (!series) {
    return isBlank && refused.field === "bookCount" ? { ...refused, error: "Choose the books or enter how many there are." } : refused;
  }
  return { series: { ...series, bookCount: Math.max(series.bookCount, last), books } };
}
