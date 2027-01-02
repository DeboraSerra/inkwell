import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { getOpenChallenges } from "@/server/challenges/challenge.service";
import { getShownChallenges } from "@/server/dashboard/dashboard.service";
import { isSectionShown } from "@/server/notebook/notebook.service";
import { ChallengeTabs } from "./ChallengeTabs";

const TITLE = "Reading challenges";

// A year's challenges with empty squares (F36). With none, there's no section.
export async function Challenges({
  year,
  className,
}: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const [challenges, isInJournal] = await Promise.all([
    getShownChallenges(user.id).then((kinds) =>
      getOpenChallenges(user.id, year, kinds),
    ),
    isSectionShown(user.id, "challenges"),
  ]);
  return challenges.length > 0 ? (
    <ChallengeTabs
      title={TITLE}
      year={year}
      challenges={challenges}
      isInJournal={isInJournal}
      className={className}
    />
  ) : null;
}

// Only shown in a year with challenges (dashboard.service.getYearSections).
export const ChallengesSkeleton = ({
  className,
}: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <Skeleton className='h-9 w-56 rounded-full' />
    <Skeleton aria-busy='true' className='h-40 w-full' />
  </Frame>
);
