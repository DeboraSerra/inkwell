import type { ChallengeKind } from "@/generated/prisma/enums";
import { challengePage, challengeTabs } from "@/lib/challenge-kinds";
import type { Challenge, OpenChallenge } from "@/types/challenges.type";

// The dashboard's challenges (F36): those of these kinds with empty squares. Named and
// numbered among all of the year's, as in the journal. Pure functions with no I/O.
export function openChallenges(challenges: readonly Challenge[], kinds: readonly ChallengeKind[]): OpenChallenge[] {
  const names = challengeTabs(challenges);
  return challenges.flatMap(({ id, kind, genre, filled, squares }, index) =>
    kinds.includes(kind) && filled < squares.length
      ? {
          id,
          kind,
          genre,
          name: names[index],
          page: challengePage(index + 1),
          filled,
          total: squares.length,
          books: squares.flatMap(({ place, asks, read }) => (read ? { id: read.bookId, title: read.title, coverUrl: read.coverUrl, place, asks } : [])),
          left: squares.flatMap(({ place, asks, read }) => (read ? [] : { place, asks })),
        }
      : [],
  );
}
