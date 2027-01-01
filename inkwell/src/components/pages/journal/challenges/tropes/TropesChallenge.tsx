"use client";

import type { Challenge } from "@/types/challenges.type";
import { BackToList } from "../../BackToList";
import { RemoveChallenge } from "../RemoveChallenge";
import { TropesCard } from "./TropesCard";

// A trope challenge's own page (11g3): its photos and how many are filled. Its genre
// is in the page's title.
export const TropesChallenge = ({ year, challenge, isPast }: Readonly<{ year: number; challenge: Challenge; isPast?: boolean }>) => (
  <>
    <TropesCard challenge={challenge} isPast={isPast} />
    <div className='mt-0.5 flex items-center justify-center gap-2'>
      <BackToList year={year} slug='challenges'>
        All challenges
      </BackToList>
      <p>
        {challenge.filled} of {challenge.squares.length} tropes
      </p>
      {!isPast && <RemoveChallenge id={challenge.id} name={`${challenge.genre} trope`} />}
    </div>
  </>
);
