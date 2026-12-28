"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { CHALLENGES, challengeName, challengePage } from "@/lib/challenge-kinds";
import { journalPath } from "@/lib/journal-pages";
import { startChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge, ChallengeInfo, ChallengeResult, TropeGenre } from "@/types/challenges.type";
import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useTransition } from "react";
import { CONTENTS_LINE, ContentsLine } from "../ContentsLine";

// The first page of the challenges (11g2), drawn like the contents, as asked by
// the user: a line starts its challenge and opens its page, or only opens it when the
// year has it. The tropes ask for a genre first, and
// can be started once for each (11g3).
export const PickChallenge = ({
  year,
  challenges,
  tropeGenres,
}: Readonly<{ year: number; challenges: Challenge[]; tropeGenres: TropeGenre[] }>) => {
  const router = useRouter();
  const [isStarting, startStarting] = useTransition();
  const start = ({ kind }: ChallengeInfo, genre?: string) => {
    if (isStarting) return;
    startStarting(async () => {
      const { place, error }: ChallengeResult = await startChallenge(year, kind, genre).catch(() => ({ error: "The challenge couldn't be started. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      if (place) router.push(journalPath(year, "challenges", challengePage(place)), { scroll: false });
    });
  };
  // A line for each trope challenge started, then one to start another.
  const genresLeft = tropeGenres.filter(({ name }) => !challenges.some((one) => one.kind === "TROPES" && one.genre === name));
  return (
    <ul className='mx-auto max-w-md'>
      {CHALLENGES.map((info) => (
        <Fragment key={info.kind}>
          {challenges.map(
            (one, index) =>
              one.kind === info.kind && (
                <li key={one.id}>
                  <Link href={journalPath(year, "challenges", challengePage(index + 1))} scroll={false} className={CONTENTS_LINE}>
                    <ContentsLine name={challengeName(one)}>
                      <span className='shrink-0'>
                        {one.filled} of {one.squares.length}
                      </span>
                    </ContentsLine>
                  </Link>
                </li>
              ),
          )}
          {info.kind === "TROPES" && genresLeft.length > 0 && (
            <li>
              <DropdownMenu>
                <DropdownMenuTrigger aria-disabled={isStarting} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                  <ContentsLine name={info.name}>
                    <span>Start</span>
                  </ContentsLine>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-60'>
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className='flex justify-between gap-2 font-normal'>
                      Choose a genre <span aria-hidden>Tropes in TBR</span>
                    </DropdownMenuLabel>
                    {genresLeft.map(({ name, covered, tropes }) => (
                      <DropdownMenuItem key={name} onClick={() => start(info, name)} className='justify-between'>
                        <span>{name}</span>{" "}
                        <span aria-hidden className='text-xs text-muted-foreground tabular-nums'>
                          {covered}/{tropes}
                        </span>
                        <span className='sr-only'>
                          {covered} of {tropes} tropes in your TBR
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )}
          {info.kind !== "TROPES" && !challenges.some(({ kind }) => kind === info.kind) && (
            <li>
              <button type='button' aria-disabled={isStarting} onClick={() => start(info)} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                <ContentsLine name={info.name}>
                  <span>Start</span>
                </ContentsLine>
              </button>
            </li>
          )}
        </Fragment>
      ))}
    </ul>
  );
};
