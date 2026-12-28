import "server-only";
import { NotFoundError, ValidationError } from "@/server/errors";
import { getJournalYears } from "@/server/stats/stats.service";
import type { SeriesDetails, TrackedSeries } from "@/types/series.type";
import { isSameSeries, SERIES_PER_YEAR, seriesPages } from "./series.rules";
import * as seriesModel from "./tracked-series.model";

const GONE = "That series isn't in your journal anymore. Reload the page.";

// The series a reader tracks in a year, in order.
export async function getTrackedSeries(userId: string, year: number): Promise<TrackedSeries[]> {
  const list = await seriesModel.listTrackedSeries(userId, year);
  return list.map(({ id, name, bookCount }) => ({ id, name, bookCount }));
}

const refuseRepeated = (others: readonly { name: string }[], name: string) => {
  const same = others.find((other) => isSameSeries(other.name, name));
  if (same) throw new ValidationError(`${same.name} is already on this year's list.`);
};

// Which page of the tracker a series is on, as the list is now.
async function pageOf(userId: string, year: number, id: string) {
  const pages = seriesPages(await seriesModel.listTrackedSeries(userId, year));
  return Math.max(0, pages.findIndex((page) => page.some((series) => series.id === id))) + 1;
}

// Adds a series at the end of a year's list, and says which page it's on.
export async function addSeries(userId: string, year: number, series: SeriesDetails): Promise<number> {
  if (!(await getJournalYears(userId)).includes(year)) throw new NotFoundError("There's no journal for that year.");
  const list = await seriesModel.listTrackedSeries(userId, year);
  refuseRepeated(list, series.name);
  if (list.length >= SERIES_PER_YEAR) throw new ValidationError(`A year can have at most ${SERIES_PER_YEAR} series.`);
  const position = (list.at(-1)?.position ?? 0) + 1;
  const { id } = await seriesModel.createTrackedSeries(userId, { ...series, year, position });
  return pageOf(userId, year, id);
}

// Changes one, and says which page it's on: with more squares it can move.
export async function editSeries(userId: string, id: string, series: SeriesDetails): Promise<number> {
  const found = await seriesModel.findTrackedSeries(userId, id);
  if (!found) throw new NotFoundError(GONE);
  const list = await seriesModel.listTrackedSeries(userId, found.year);
  refuseRepeated(list.filter((other) => other.id !== id), series.name);
  if (!(await seriesModel.updateTrackedSeries(userId, id, series))) throw new NotFoundError(GONE);
  return pageOf(userId, found.year, id);
}

export async function removeSeries(userId: string, id: string) {
  if (!(await seriesModel.deleteTrackedSeries(userId, id))) throw new NotFoundError(GONE);
}
