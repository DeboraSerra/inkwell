"use client";

import type { Challenge } from "@/types/challenges.type";
import { RemoveChallenge } from "../RemoveChallenge";
import { TropesCard } from "./TropesCard";

// A trope challenge's own page (11g3): its photos and how many are filled. Its genre
// is in the page's title.
export const TropesChallenge = ({ challenge }: Readonly<{ challenge: Challenge }>) => (
  <>
    <TropesCard challenge={challenge} />
    <div className='mt-2 flex items-center justify-center gap-2'>
      <p>
        {challenge.filled} of {challenge.squares.length} tropes
      </p>
      <RemoveChallenge id={challenge.id} name={`${challenge.genre} trope`} />
    </div>
  </>
);
