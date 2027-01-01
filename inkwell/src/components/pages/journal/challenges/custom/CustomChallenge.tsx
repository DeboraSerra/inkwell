"use client";

import type { Challenge } from "@/types/challenges.type";
import { BackToList } from "../../BackToList";
import { RemoveChallenge } from "../RemoveChallenge";
import { CustomCard } from "./CustomCard";

// The page of a challenge the reader wrote (F26): its checklist and how much of it is done.
export const CustomChallenge = ({ year, challenge, isPast }: Readonly<{ year: number; challenge: Challenge; isPast?: boolean }>) => (
  <>
    <CustomCard challenge={challenge} isPast={isPast} />
    <div className='mt-0.5 flex items-center justify-center gap-2'>
      <BackToList year={year} slug='challenges'>
        All challenges
      </BackToList>
      <p>
        {challenge.filled} of {challenge.squares.length} {challenge.squares.length === 1 ? "book" : "books"}
      </p>
      {!isPast && <RemoveChallenge id={challenge.id} name='custom' leaves='Its page and what you wrote are deleted.' />}
    </div>
  </>
);
