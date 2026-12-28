"use client";

import { toast } from "@/components/ui/toast";
import { CHALLENGES, challengePage } from "@/lib/challenge-kinds";
import { journalPath } from "@/lib/journal-pages";
import { startChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge, ChallengeInfo, ChallengeResult } from "@/types/challenges.type";
import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { CONTENTS_LINE, ContentsLine } from "../ContentsLine";

// The first page of the challenges (11g2), drawn like the contents, as asked by
// the user: a line starts its challenge and opens its page, or only opens it when the
// year has it.
export const PickChallenge = ({ year, challenges }: Readonly<{ year: number; challenges: Challenge[] }>) => {
  const router = useRouter();
  const [isStarting, startStarting] = useTransition();
  const start = ({ kind }: ChallengeInfo) => {
    if (isStarting) return;
    startStarting(async () => {
      const { place, error }: ChallengeResult = await startChallenge(year, kind).catch(() => ({ error: "The challenge couldn't be started. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      if (place) router.push(journalPath(year, "challenges", challengePage(place)), { scroll: false });
    });
  };
  return (
    <ul className='mx-auto max-w-md'>
      {CHALLENGES.map((info) => {
        const index = challenges.findIndex(({ kind }) => kind === info.kind);
        const started = index < 0 ? undefined : challenges[index];
        return (
          <li key={info.kind}>
            {started ? (
              <Link href={journalPath(year, "challenges", challengePage(index + 1))} scroll={false} className={CONTENTS_LINE}>
                <ContentsLine name={info.name}>
                  <span>
                    {started.filled} of {started.squares.length}
                  </span>
                </ContentsLine>
              </Link>
            ) : (
              <button type='button' aria-disabled={isStarting} onClick={() => start(info)} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                <ContentsLine name={info.name}>
                  <span>Start</span>
                </ContentsLine>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
