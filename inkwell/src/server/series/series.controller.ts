"use server";

// Server actions for the series tracker. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError, ValidationError } from "@/server/errors";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import type { BringSeriesResult, LoadSeriesLibraryResult, RemoveSeriesResult, SaveSeriesResult } from "@/types/series.type";
import { FewerSquaresError } from "./series.rules";
import { parseChoices, parseNewSeries, parseSeries, seriesIdInput, yearInput } from "./series.schema";
import * as seriesService from "./series.service";

const INVALID_REQUEST = "That series couldn't be read. Reload the page and try again.";

// The contents have the number of each page, which a new one moves.
const refreshJournal = () => revalidatePath("/journal/[year]/[[...page]]", "page");

// Besides the number of books, only the name can be refused by a service.
const problemOf = (problem: unknown): SaveSeriesResult => {
  if (problem instanceof FewerSquaresError) return { error: problem.message, field: "bookCount" };
  if (problem instanceof ValidationError) return { error: problem.message, field: "name" };
  if (problem instanceof DomainError) return { error: problem.message };
  throw problem;
};

export async function addSeries(year: unknown, value: unknown): Promise<SaveSeriesResult> {
  const user = await requireUser();
  const parsedYear = yearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  const { series, ...refused } = parseNewSeries(value);
  if (!series) return refused;
  try {
    const page = await seriesService.addSeries(user.id, parsedYear.data, series, await isNotebookWide());
    refreshJournal();
    return { page };
  } catch (problem) {
    return problemOf(problem);
  }
}

export async function bringUnfinishedSeries(year: unknown): Promise<BringSeriesResult> {
  const user = await requireUser();
  const parsedYear = yearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  try {
    const count = await seriesService.bringUnfinished(user.id, parsedYear.data);
    refreshJournal();
    return { count };
  } catch (problem) {
    return { error: problemOf(problem).error };
  }
}

export async function editSeries(id: unknown, value: unknown): Promise<SaveSeriesResult> {
  const user = await requireUser();
  const parsedId = seriesIdInput.safeParse(id);
  if (!parsedId.success) return { error: INVALID_REQUEST };
  const { series, ...refused } = parseSeries(value);
  if (!series) return refused;
  try {
    const page = await seriesService.editSeries(user.id, parsedId.data, series, await isNotebookWide());
    refreshJournal();
    return { page };
  } catch (problem) {
    return problemOf(problem);
  }
}

export async function loadSeriesLibrary(): Promise<LoadSeriesLibraryResult> {
  const user = await requireUser();
  return { books: await seriesService.listLibrary(user.id) };
}

export async function chooseSeriesBooks(id: unknown, value: unknown): Promise<SaveSeriesResult> {
  const user = await requireUser();
  const parsedId = seriesIdInput.safeParse(id);
  const choices = parseChoices(value);
  if (!parsedId.success || !choices) return { error: INVALID_REQUEST };
  try {
    const page = await seriesService.chooseBooks(user.id, parsedId.data, choices, await isNotebookWide());
    refreshJournal();
    return { page };
  } catch (problem) {
    return { error: problemOf(problem).error };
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
