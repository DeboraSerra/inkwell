"use client";

import { BookCover } from "@/components/common/BookCover";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIsExample } from "@/hooks/use-is-example";
import { useToday } from "@/hooks/useToday";
import { MONTHS, shortMonth } from "@/lib/month-names";
import { hasWinner } from "@/server/matrix/matrix.rules";
import type { MonthFavorite } from "@/types/favorites.type";
import type { Matrix } from "@/types/matrix.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { useState } from "react";
import { MonthBook } from "../matrix/MonthBook";
import { MonthChoice } from "./MonthChoice";
import { Rosette } from "./Rosette";

const PER_STRING = 4;
const STRINGS = [0, 1, 2];

// How low the string hangs over each cover, and how the wind left it.
const HANGS = ["mt-1", "mt-2.5", "mt-2.5", "mt-1"];
const TILTS = [
  "-rotate-2",
  "rotate-1",
  "-rotate-1",
  "rotate-2",
  "rotate-1",
  "-rotate-2",
  "rotate-2",
];

// As large as its month allows, with room for the name under it.
const SHEET = "aspect-2/3 w-[84%] max-w-[calc((var(--row)-2.75rem)*2/3)]";

// A title written on a cover without a picture stays inside its frame.
const TITLE = "[&>span]:px-[9%] [&>span>span]:text-[max(0.5rem,13.5cqw)]";

// A month's place on the string: its book, an empty one to choose it, or a blank
// sheet while there is nothing to choose from.
const Hanging = ({
  favorite: { pick, books },
  isWinner,
}: Readonly<{ favorite: MonthFavorite; isWinner: boolean }>) => {
  if (pick) {
    return (
      <span className={cn(SHEET, "relative")}>
        <BookCover
          src={pick.coverUrl}
          title={pick.title}
          isTitleLarge
          className={cn(
            "size-full",
            TITLE,
            isWinner
              ? "shadow-[0_0_0.75rem_0.25rem_var(--color-anzac-400)]"
              : "shadow-md",
          )}
          width={100}
          height={150}
        />
        {isWinner && (
          <Rosette className='absolute -right-2 -bottom-3 w-[46%]' />
        )}
      </span>
    );
  }
  if (books.length === 0)
    return <span className={cn(SHEET, "rounded-sm bg-border/50")} />;
  return (
    <span
      className={cn(
        SHEET,
        "flex items-center justify-center rounded-sm border-[1.5px] border-dashed border-accent bg-card text-base text-accent @max-xs:text-sm",
      )}
    >
      Choose
    </span>
  );
};

// The books of the month (11h2): the year's covers pegged to three strings, chosen by the
// user. Clicking a month picks its book, or changes it, any time. The matrix's winner, the
// book of the year, is marked on its string (11h7), also chosen by the user.
export const MonthFavorites = ({
  year,
  favorites,
  matrix,
}: Readonly<{ year: number; favorites: MonthFavorite[]; matrix?: Matrix }>) => {
  // One popup for all the months.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const today = useToday();
  const isExample = useIsExample();
  const winner =
    matrix && hasWinner(matrix, year, today)
      ? matrix.places[0].month
      : undefined;
  const isCompared = (month: number) =>
    matrix?.choices.some(({ pair }) => pair.includes(month)) ?? false;
  return (
    <>
      <div className='relative h-[calc(var(--row)*3)] [--row:calc((27.5rem+var(--page-extra))/3)] @4xl:[--row:calc((28rem+var(--page-extra))/3)]'>
        {STRINGS.map((string) => (
          <svg
            key={string}
            aria-hidden
            viewBox='0 0 100 20'
            preserveAspectRatio='none'
            style={{ top: `${(string * 100) / STRINGS.length}%` }}
            className='absolute -inset-x-2 h-5 w-[calc(100%+1rem)] fill-none stroke-merino-800 stroke-[1.5]'
          >
            <path d='M0 2Q50 22 100 2' vectorEffect='non-scaling-stroke' />
          </svg>
        ))}
        <ol className='relative grid size-full grid-cols-4 grid-rows-3'>
          {favorites.map((favorite, index) => {
            const { month, pick, books } = favorite;
            const name = MONTHS[index];
            const place = cn(
              "flex w-full origin-top flex-col items-center rounded-sm pt-1.5",
              HANGS[index % PER_STRING],
              TILTS[index % TILTS.length],
            );
            const hanging = (
              <>
                <span
                  aria-hidden
                  className='absolute -top-0.5 z-10 h-4 w-1.5 rounded-xs border-r-2 border-anzac-600 bg-anzac-500'
                />
                <span aria-hidden className='contents'>
                  <Hanging favorite={favorite} isWinner={month === winner} />
                </span>
                <span
                  aria-hidden
                  className='mt-0.5 text-lg leading-5 @4xl:text-xl @4xl:leading-6'
                >
                  {shortMonth(name)}
                </span>
              </>
            );
            return (
              <li
                key={month}
                className='relative flex min-w-0 items-start justify-center'
              >
                {books.length > 0 ? (
                  <PopoverTrigger
                    handle={popup}
                    payload={month}
                    className={cn(
                      place,
                      "relative cursor-pointer focus-ring data-popup-open:bg-anzac-300/20 hover:bg-anzac-300/20",
                    )}
                  >
                    <span className='sr-only'>
                      {`${name}: ${pick?.title ?? "choose a book"}${month === winner ? ", the book of the year" : ""}`}
                    </span>
                    {hanging}
                  </PopoverTrigger>
                ) : (
                  <span className={cn(place, "relative text-muted-foreground")}>
                    {hanging}
                    <span className='sr-only'>
                      {name}: no books to choose from
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <Popover handle={popup}>
        {({ payload }) => {
          const favorite = favorites.find(({ month }) => month === payload);
          return (
            <PopoverContent className='max-h-(--available-height) w-64 overflow-y-auto'>
              {isExample && favorite?.pick && <MonthBook month={favorite.month} book={favorite.pick} />}
              {favorite && !isExample && (
                <MonthChoice
                  year={year}
                  favorite={favorite}
                  isCompared={isCompared(favorite.month)}
                  onDone={() => popup.close()}
                />
              )}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
