import { z } from "zod";
import type { SaveSeriesResult, SeriesDetails } from "@/types/series.type";
import { SERIES_BOOKS_MAX, SERIES_NAME_MAX } from "./series.rules";

const INVALID_REQUEST = "That series couldn't be read. Reload the page and try again.";

export const yearInput = z.number().int().min(1).max(9999);
export const seriesIdInput = z.uuid();
// Far above the limits, so what's refused here isn't something typed.
const input = z.object({ name: z.string().max(2000), bookCount: z.string().max(100) });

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
