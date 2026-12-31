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
import { CHALLENGES, challengeName, challengeNumbers, challengePage } from "@/lib/challenge-kinds";
import { journalPath } from "@/lib/journal-pages";
import { canStartBingo } from "@/server/challenges/bingo.rules";
import { startChallenge } from "@/server/challenges/challenge.controller";
import { canStartCustom } from "@/server/challenges/custom.rules";
import type { BingoDeal, Challenge, ChallengeInfo, ChallengeResult, TropeGenre } from "@/types/challenges.type";
import { cn } from "cn";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useTransition } from "react";
import { CONTENTS_LINE, ContentsLine } from "../ContentsLine";
import { StartBingo } from "./bingo/StartBingo";
import { StartCustom } from "./custom/StartCustom";
import { StartNames } from "./StartNames";

const isOnceAYear = (kind: ChallengeInfo["kind"]) => kind !== "TROPES" && kind !== "BINGO" && kind !== "CUSTOM";

// The first page of the challenges (11g2), drawn like the contents, as asked by
// the user: a line starts its challenge and opens its page, or only opens it when the
// year has it. The tropes ask for a genre first, and
// can be started once for each (11g3). The bingo shows its card first (11g4), and
// offers another once those started are full. The authors (F21) and the genres (F22) are
// shown first too.
// The reader writes a custom one, and another once it's full (F26).
// The tropes, the bingo and the custom ones have those started listed under their
// line, which always stays (asked by the user). A past year only lists those it started.
export const PickChallenge = ({
  year,
  challenges,
  tropeGenres,
  isPast = false,
}: Readonly<{ year: number; challenges: Challenge[]; tropeGenres: TropeGenre[]; isPast?: boolean }>) => {
  const router = useRouter();
  const [isStarting, startStarting] = useTransition();
  const start = ({ kind }: ChallengeInfo, genre?: string, ...card: [BingoDeal?, string[]?]) => {
    if (isStarting) return;
    startStarting(async () => {
      const { place, error }: ChallengeResult = await startChallenge(year, kind, genre, ...card).catch(() => ({ error: "The challenge couldn't be started. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      if (place) router.push(journalPath(year, "challenges", challengePage(place)), { scroll: false });
    });
  };
  const genresLeft = tropeGenres.filter(({ name }) => !challenges.some((one) => one.kind === "TROPES" && one.genre === name));
  const numbers = challengeNumbers(challenges);
  // Bingos have the same name as their line, so even the only one has its number.
  const nameOf = (one: Challenge, index: number) => (one.kind === "BINGO" ? `${challengeName(one)} ${numbers[index] ?? 1}` : challengeName(one));
  const linesOf = (kind: ChallengeInfo["kind"]) =>
    challenges.map(
      (one, index) =>
        one.kind === kind && (
          <li key={one.id}>
            <Link href={journalPath(year, "challenges", challengePage(index + 1))} prefetch={false} scroll={false} className={CONTENTS_LINE}>
              <ContentsLine name={nameOf(one, index)}>
                <span className='shrink-0'>
                  {one.filled} of {one.squares.length}
                </span>
              </ContentsLine>
            </Link>
          </li>
        ),
    );
  const isStarted = (kind: ChallengeInfo["kind"]) => challenges.some((one) => one.kind === kind);
  const startedUnder = (kind: ChallengeInfo["kind"]) => isStarted(kind) && <ul className='pl-5 @max-xs:pl-3 @max-xs:text-base'>{linesOf(kind)}</ul>;
  const lineSaying = (name: string, why: string) => (
    <p className={cn(CONTENTS_LINE, "pointer-events-none")}>
      <ContentsLine name={name}>
        <span>{why}</span>
      </ContentsLine>
    </p>
  );
  if (isPast) {
    return (
      <ul className='mx-auto max-w-md'>
        {CHALLENGES.filter(({ kind }) => isStarted(kind)).map(({ kind, name }) => (
          <Fragment key={kind}>
            {isOnceAYear(kind) ? (
              linesOf(kind)
            ) : (
              <li>
                <p className={cn(CONTENTS_LINE, "pointer-events-none")}>{name}</p>
                {startedUnder(kind)}
              </li>
            )}
          </Fragment>
        ))}
      </ul>
    );
  }
  const whyNotAnother = (kind: ChallengeInfo["kind"]) => (challenges.some((one) => one.kind === kind && one.filled < one.squares.length) ? "In progress" : "All started");
  return (
    <ul className='mx-auto max-w-md'>
      {CHALLENGES.map((info) => (
        <Fragment key={info.kind}>
          {isOnceAYear(info.kind) && linesOf(info.kind)}
          {info.kind === "TROPES" && (
            <li>
              {genresLeft.length > 0 ? (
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
              ) : (
                lineSaying(info.name, "All started")
              )}
              {startedUnder(info.kind)}
            </li>
          )}
          {info.kind === "BINGO" && (
            <li>
              {canStartBingo(challenges) ? (
                <StartBingo key={challenges.length} year={year} isStarting={isStarting} onStart={(card) => start(info, "", card)} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                  <ContentsLine name={info.name}>
                    <span>Start</span>
                  </ContentsLine>
                </StartBingo>
              ) : (
                lineSaying(info.name, whyNotAnother("BINGO"))
              )}
              {startedUnder(info.kind)}
            </li>
          )}
          {(info.kind === "AUTHORS" || info.kind === "GENRES") && !isStarted(info.kind) && (
            <li>
              <StartNames kind={info.kind} year={year} isStarting={isStarting} onStart={(names) => start(info, "", undefined, names)} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                <ContentsLine name={info.name}>
                  <span>Start</span>
                </ContentsLine>
              </StartNames>
            </li>
          )}
          {info.kind === "CUSTOM" && (
            <li>
              {canStartCustom(challenges) ? (
                <StartCustom key={challenges.length} year={year} className={cn(CONTENTS_LINE, "cursor-pointer")}>
                  <ContentsLine name={info.name}>
                    <span>Start</span>
                  </ContentsLine>
                </StartCustom>
              ) : (
                lineSaying(info.name, whyNotAnother("CUSTOM"))
              )}
              {startedUnder(info.kind)}
            </li>
          )}
          {info.kind === "ALPHABET" && !isStarted("ALPHABET") && (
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
