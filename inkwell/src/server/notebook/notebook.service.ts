import "server-only";
import { NotFoundError } from "@/server/errors";
import { getJournalYears } from "@/server/stats/stats.service";
import { listChallengeYears } from "@/server/challenges/challenge.model";
import { listSeriesYears } from "@/server/series/tracked-series.model";
import type { JournalInfo, NotebookCover } from "@/types/journal.type";
import * as notebookModel from "./notebook.model";
import { hiddenSections } from "./notebook.rules";

// The reader's notebooks for the sidebar, oldest first.
export async function listJournals(userId: string, now = new Date()): Promise<JournalInfo[]> {
  const [years, series, challenges] = await Promise.all([getJournalYears(userId, now), listSeriesYears(userId), listChallengeYears(userId)]);
  return years.map((year) => ({ year, hidden: hiddenSections(year, { series: series.includes(year), challenges: challenges.includes(year) }, now) }));
}

// The reader's own message on a year's cover, or null for the ready-made one.
export async function getCoverMessage(userId: string, year: number): Promise<string | null> {
  return (await notebookModel.findNotebook(userId, year))?.coverMessage ?? null;
}

export async function saveCover(userId: string, cover: NotebookCover) {
  if (!(await getJournalYears(userId)).includes(cover.year)) throw new NotFoundError("There's no journal for that year.");
  await notebookModel.saveCoverMessage(userId, cover);
}
