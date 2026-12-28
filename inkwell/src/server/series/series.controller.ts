"use server";

// Server actions for the series tracker. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError, ValidationError } from "@/server/errors";
import type { RemoveSeriesResult, SaveSeriesResult } from "@/types/series.type";
import { parseSeries, seriesIdInput, yearInput } from "./series.schema";
import * as seriesService from "./series.service";

const INVALID_REQUEST = "That series couldn't be read. Reload the page and try again.";

// The contents have the number of each page, which a new one moves.
const refreshJournal = () => revalidatePath("/journal/[year]/[[...page]]", "page");

// A name already on the list is the only thing typed that a service refuses.
const problemOf = (problem: unknown): SaveSeriesResult => {
  if (problem instanceof ValidationError) return { error: problem.message, field: "name" };
  if (problem instanceof DomainError) return { error: problem.message };
  throw problem;
};

export async function addSeries(year: unknown, value: unknown): Promise<SaveSeriesResult> {
  const user = await requireUser();
  const parsedYear = yearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  const { series, ...refused } = parseSeries(value);
  if (!series) return refused;
  try {
    const page = await seriesService.addSeries(user.id, parsedYear.data, series);
    refreshJournal();
    return { page };
  } catch (problem) {
    return problemOf(problem);
  }
}

export async function editSeries(id: unknown, value: unknown): Promise<SaveSeriesResult> {
  const user = await requireUser();
  const parsedId = seriesIdInput.safeParse(id);
  if (!parsedId.success) return { error: INVALID_REQUEST };
  const { series, ...refused } = parseSeries(value);
  if (!series) return refused;
  try {
    const page = await seriesService.editSeries(user.id, parsedId.data, series);
    refreshJournal();
    return { page };
  } catch (problem) {
    return problemOf(problem);
  }
}

export async function removeSeries(id: unknown): Promise<RemoveSeriesResult> {
  const user = await requireUser();
  const parsedId = seriesIdInput.safeParse(id);
  if (!parsedId.success) return { error: INVALID_REQUEST };
  try {
    await seriesService.removeSeries(user.id, parsedId.data);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  refreshJournal();
  return {};
}
