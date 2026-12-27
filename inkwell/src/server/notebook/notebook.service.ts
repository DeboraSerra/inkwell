import "server-only";
import { NotFoundError } from "@/server/errors";
import { getJournalYears } from "@/server/stats/stats.service";
import type { NotebookCover } from "@/types/journal.type";
import * as notebookModel from "./notebook.model";

// The reader's own message on a year's cover, or null for the ready-made one.
export async function getCoverMessage(userId: string, year: number): Promise<string | null> {
  return (await notebookModel.findNotebook(userId, year))?.coverMessage ?? null;
}

export async function saveCover(userId: string, cover: NotebookCover) {
  if (!(await getJournalYears(userId)).includes(cover.year)) throw new NotFoundError("There's no journal for that year.");
  await notebookModel.saveCoverMessage(userId, cover);
}
