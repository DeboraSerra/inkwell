"use client";

import type { Challenge } from "@/types/challenges.type";
import { BackToList } from "../../BackToList";
import { RemoveChallenge } from "../RemoveChallenge";
import { AuthorsCard } from "./AuthorsCard";

// The author challenge's own page (F21): its name tags and how many are filled.
export const AuthorsChallenge = ({ year, challenge, isPast }: Readonly<{ year: number; challenge: Challenge; isPast?: boolean }>) => (
  <>
    <AuthorsCard challenge={challenge} isPast={isPast} />
    <div className='mt-0.5 flex items-center justify-center gap-2'>
      <BackToList year={year} slug='challenges'>
        All challenges
      </BackToList>
      <p>
        {challenge.filled} of {challenge.squares.length} authors
      </p>
      {!isPast && <RemoveChallenge id={challenge.id} name='author' />}
    </div>
  </>
);
