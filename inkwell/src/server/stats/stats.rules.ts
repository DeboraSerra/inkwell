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
