import "server-only";
import * as userModel from "@/server/auth/user.model";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { NotFoundError } from "@/server/errors";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { listMonthPickYears } from "@/server/favorites/month-pick.model";
import { listGoalYears } from "@/server/goals/reading-goal.model";
import { listGraveYears } from "@/server/graveyard/graveyard.service";
import { listReadingDays } from "@/server/stats/stats.model";
import { getJournalYears } from "@/server/stats/stats.service";
import { listChallengeYears } from "@/server/challenges/challenge.model";
import { listSeriesYears } from "@/server/series/tracked-series.model";
import { listTbrYears } from "@/server/tbr/tbr.service";
import type { JournalChoice, JournalInfo, NotebookCover } from "@/types/journal.type";
import * as notebookModel from "./notebook.model";
import { FEWEST_COMPARED, hiddenSections, isPastYear, journalChoices, withJournalSection } from "./notebook.rules";

const hiddenByReader = async (userId: string) => (await userModel.findUserById(userId))?.hiddenJournalSections ?? [];

// Every section, and whether the reader shows it (F39).
export async function getJournalChoices(userId: string): Promise<JournalChoice[]> {
  return journalChoices(await hiddenByReader(userId));
}

// Whether links from elsewhere can lead to a section.
export async function isSectionShown(userId: string, slug: string): Promise<boolean> {
  return !(await hiddenByReader(userId)).includes(slug);
}

export async function setJournalSectionShown(userId: string, slug: string, isShown: boolean) {
  await userModel.setHiddenJournalSections(userId, withJournalSection(await hiddenByReader(userId), slug, isShown));
}

// These years' notebooks, each with the sections it doesn't have: those the reader
// took out, and those it has nothing for. Only past years can miss any but the matrix, so what decides the others is read only when there's one.
export async function describeJournals(userId: string, years: number[], now: Date): Promise<JournalInfo[]> {
  const past = years.filter((year) => isPastYear(year, now));
  const ifPast = async <T>(list: () => Promise<T[]>): Promise<T[]> => (past.length > 0 ? list() : []);
  const [tbr, series, readingDays, challenges, pickYears, graveYears, byReader, goals] = await Promise.all([
    ifPast(() => listTbrYears(userId, past)),
    ifPast(() => listSeriesYears(userId)),
    ifPast(() => listReadingDays(userId)),
    ifPast(() => listChallengeYears(userId)),
    listMonthPickYears(userId),
    ifPast(() => listGraveYears(userId)),
    hiddenByReader(userId),
    ifPast(() => listGoalYears(userId)),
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
    const hasDays = readingDays.some(({ date }) => date.getUTCFullYear() === year);
    const use = {
      // Its best streak is there too.
      goals: goals.includes(year) || hasDays,
      tbr: tbr.includes(year),
      series: series.includes(year),
      "reading-tracker": hasDays,
      challenges: challenges.includes(year),
      matrix: (picks.get(year) ?? 0) >= FEWEST_COMPARED,
      graveyard: graveYears.includes(year),
    };
    return { year, hidden: [...new Set([...hiddenSections(year, use, now), ...byReader])] };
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
