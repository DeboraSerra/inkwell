"use client";

import { BookCover } from "@/components/common/BookCover";
import { TapTooltip } from "@/components/common/TapTooltip";
import type { OpenChallenge } from "@/types/challenges.type";
import { Ring } from "../Ring";
import { LeftSquares } from "./LeftSquares";

// How much of a challenge is filled, with which books, and what's left.
export const ChallengeProgress = ({
  year,
  challenge,
}: Readonly<{ year: number; challenge: OpenChallenge }>) => {
  const { name, filled, total, books } = challenge;
  return (
    // On a phone, the covers are beside the circle on a line that's swiped, over the squares.
    <div className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 @xl:gap-x-6'>
      <div className='relative flex size-24 items-center justify-center @xl:row-span-2 @xl:size-32'>
        <Ring done={filled} goal={total} />
        <p className='flex flex-col items-center'>
          <span className='text-2xl font-semibold @xl:text-3xl'>{filled}</span>{" "}
          <span className='text-sm text-muted-foreground'>/ {total}</span>
        </p>
      </div>
      {books.length > 0 ? (
        <ul
          aria-label={`Books in ${name}`}
          className='-m-0.5 flex gap-1.5 overflow-x-auto p-0.5 scrollbar-none fade-ends @xl:flex-wrap @xl:self-end'
        >
          {books.map(({ place, asks, title, coverUrl }) => (
            <li key={place} className='flex shrink-0'>
              <TapTooltip
                label={`${title}, for ${asks}`}
                content={
                  <span className='flex flex-col'>
                    <span className='font-semibold'>{title}</span>
                    <span>{asks}</span>
                  </span>
                }
                className='cursor-pointer rounded-sm focus-ring'
              >
                <BookCover
                  src={coverUrl}
                  title={title}
                  lazy
                  className='h-18 w-12 @xl:h-16 @xl:w-11'
                  width={48}
                  height={72}
                />
              </TapTooltip>
            </li>
          ))}
        </ul>
      ) : (
        <p className='text-muted-foreground @xl:self-end'>No books yet.</p>
      )}
      <div className='col-span-2 @xl:col-span-1 @xl:self-start'>
        <LeftSquares year={year} challenge={challenge} />
      </div>
    </div>
  );
};
