"use client";

import type { Challenge } from "@/types/challenges.type";
import { BackToList } from "../../BackToList";
import { RemoveChallenge } from "../RemoveChallenge";
import { GenresCard } from "./GenresCard";

// The genre challenge's own page (F22): its passport stamps and how many are filled.
export const GenresChallenge = ({ year, challenge, isPast }: Readonly<{ year: number; challenge: Challenge; isPast?: boolean }>) => (
  <>
    <GenresCard challenge={challenge} isPast={isPast} />
    <div className='mt-0.5 flex items-center justify-center gap-2'>
      <BackToList year={year} slug='challenges'>
        All challenges
      </BackToList>
      <p>
        {challenge.filled} of {challenge.squares.length} genres
      </p>
      {!isPast && <RemoveChallenge id={challenge.id} name='genre' />}
    </div>
  </>
);
