"use client";

import type { Challenge } from "@/types/challenges.type";
import { BackToList } from "../../BackToList";
import { RemoveChallenge } from "../RemoveChallenge";
import { PlayedBingo } from "./PlayedBingo";

// The bingo's own page (11g4): its card, and how many squares have a book. The free
// one isn't counted.
export const BingoChallenge = ({ year, challenge, isPast }: Readonly<{ year: number; challenge: Challenge; isPast?: boolean }>) => (
  <>
    <PlayedBingo challenge={challenge} isPast={isPast} className='h-[calc(26.25rem+var(--page-extra))] @4xl:h-[calc(28rem+var(--page-extra))]' />
    <div className='mt-0.5 flex items-center justify-center gap-2'>
      <BackToList year={year} slug='challenges'>
        All challenges
      </BackToList>
      <p>
        {challenge.filled} of {challenge.squares.length} squares
      </p>
      {!isPast && <RemoveChallenge id={challenge.id} name='bingo' />}
    </div>
  </>
);
