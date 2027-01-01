import "server-only";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { NotFoundError } from "@/server/errors";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { listMonthPickYears } from "@/server/favorites/month-pick.model";
import { listGraveYears } from "@/server/graveyard/graveyard.service";
import { listReadingDays } from "@/server/stats/stats.model";
import { getJournalYears } from "@/server/stats/stats.service";
import { listChallengeYears } from "@/server/challenges/challenge.model";
import { listSeriesYears } from "@/server/series/tracked-series.model";
import { listTbrYears } from "@/server/tbr/tbr.service";
import type { JournalInfo, NotebookCover } from "@/types/journal.type";
import * as notebookModel from "./notebook.model";
import { FEWEST_COMPARED, hiddenSections, isPastYear } from "./notebook.rules";

// These years' notebooks, each with the sections it doesn't have. Only past years can miss
// any but the matrix, so what decides the others is read only when there's one.
export async function describeJournals(userId: string, years: number[], now: Date): Promise<JournalInfo[]> {
  const past = years.filter((year) => isPastYear(year, now));
  const ifPast = async <T>(list: () => Promise<T[]>): Promise<T[]> => (past.length > 0 ? list() : []);
  const [tbr, series, readingDays, challenges, pickYears, graveYears] = await Promise.all([
    ifPast(() => listTbrYears(userId, past)),
    ifPast(() => listSeriesYears(userId)),
    ifPast(() => listReadingDays(userId)),
    ifPast(() => listChallengeYears(userId)),
    listMonthPickYears(userId),
    ifPast(() => listGraveYears(userId)),
  ]);
  // A pick can stop counting, so the books are what's counted.
  const picks = new Map(
    await Promise.all(
      years
        .filter((year) => pickYears.includes(year))
        .map(async (year) => [year, (await getMonthFavorites(userId, year)).filter(({ pick }) => pick).length] as const),
    ),
  );
  return years.map((year) => {
    const use = {
      tbr: tbr.includes(year),
      series: series.includes(year),
      "reading-tracker": readingDays.some(({ date }) => date.getUTCFullYear() === year),
      challenges: challenges.includes(year),
      matrix: (picks.get(year) ?? 0) >= FEWEST_COMPARED,
      graveyard: graveYears.includes(year),
    };
    return { year, hidden: hiddenSections(year, use, now) };
  });
}

// The reader's notebooks for the sidebar, most recent first.
export async function listJournals(userId: string, now: Date): Promise<JournalInfo[]> {
  return describeJournals(userId, (await getJournalYears(userId, now)).toReversed(), now);
}

// The reader's own message on a year's cover, or null for the ready-made one.
export async function getCoverMessage(userId: string, year: number): Promise<string | null> {
  return (await notebookModel.findNotebook(userId, year))?.coverMessage ?? null;
}

export async function saveCover(userId: string, cover: NotebookCover) {
  if (!(await getJournalYears(userId, await getReaderDay(userId))).includes(cover.year)) throw new NotFoundError("There's no journal for that year.");
  await notebookModel.saveCoverMessage(userId, cover);
}
