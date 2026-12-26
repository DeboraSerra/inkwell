import type { ReadingStreak } from "@/types/stats.type";

// Pure ordering and bucketing for the dashboard (Phase 9), unit-tested
// without a database.

// "Currently reading": the most recently started first. Books whose current
// read has no start date go after those, newest added first.
export function sortByLatestStart<T extends { id: string; addedAt: Date; startedAt: Date | null }>(books: readonly T[]) {
  return [...books].sort((a, b) => {
    if (a.startedAt && b.startedAt) {
      const byStart = b.startedAt.getTime() - a.startedAt.getTime();
      if (byStart) return byStart;
    } else if (a.startedAt || b.startedAt) {
      return a.startedAt ? -1 : 1;
    }
    return b.addedAt.getTime() - a.addedAt.getTime() || a.id.localeCompare(b.id);
  });
}

const DAY_MS = 86_400_000;
const RECENT_DAYS = 8;

export const dayText = (date: Date) => date.toISOString().slice(0, 10);

const daysBefore = (day: string, count: number) => dayText(new Date(Date.parse(day) - count * DAY_MS));

// The run of days in a row ending on the latest one. `days` are distinct,
// newest first.
export function latestStreak(days: readonly string[]): ReadingStreak {
  const [lastDay = null] = days;
  const gap = days.findIndex((day, index) => lastDay && day !== daysBefore(lastDay, index));
  return { lastDay, length: gap === -1 ? days.length : gap, recent: days.slice(0, RECENT_DAYS) };
}

// The streak as it stands on the reader's day: a day not read yet doesn't end
// it, a whole day missed does.
export const currentStreak = ({ lastDay, length }: ReadingStreak, today: string) =>
  lastDay && lastDay >= daysBefore(today, 1) ? length : 0;

// The seven days up to today, and whether something was read on each.
export const lastSevenDays = ({ recent }: ReadingStreak, today: string) =>
  [6, 5, 4, 3, 2, 1, 0].map((count) => {
    const day = daysBefore(today, count);
    return { day, read: recent.includes(day) };
  });
