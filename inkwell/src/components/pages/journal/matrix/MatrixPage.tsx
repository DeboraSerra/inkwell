"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { journalPath } from "@/lib/journal-pages";
import { matrixSquares, monthColors, pairAfterKey, pairLabel, winnerOf } from "@/lib/matrix-squares";
import { MONTHS, shortMonth } from "@/lib/month-names";
import { matrixPairs } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixPair } from "@/types/matrix.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { MatrixRanking } from "./MatrixRanking";
import { MonthBook } from "./MonthBook";
import { PairChoice } from "./PairChoice";

const ALL = MONTHS.map((_, index) => index + 1);
// Three letters for every month, to fit its square.
const nameOf = (month: number) => shortMonth(MONTHS[month - 1]).slice(0, 3);
const samePair = (one: MatrixPair, other: MatrixPair) => one[0] === other[0] && one[1] === other[1];

const SQUARE = "text-sm leading-none whitespace-nowrap @max-xs:text-[0.6875rem] @max-xs:leading-none @4xl:text-base @4xl:leading-none";
const BUTTON = "flex cursor-pointer items-center focus-ring focus-visible:ring-inset";
const ON_PAPER = "data-popup-open:bg-anzac-300/40 hover:bg-anzac-300/40";
// In the text's color, which shows on every month's.
const ON_COLOR = "inset-ring-current data-popup-open:inset-ring-1 hover:inset-ring-1 focus-visible:ring-current";

// The year's matrix (11h4), as the user's paper one: a row for each month, ending in its
// own square and its book, and in the others the month whose book was liked more. The last row counts each one's wins. Clicking
// a square chooses between its two books, and clicking a month shows its book. The squares
// are one stop for the keyboard, moved through with the arrows, so they don't turn the
// page there.
export const MatrixPage = ({ year, matrix }: Readonly<{ year: number; matrix: Matrix }>) => {
  // One popup for all the squares.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const [visited, setVisited] = useState<MatrixPair>();
  const grid = useRef<HTMLTableElement>(null);
  const months = matrix.books.map(({ month }) => month);
  const pairCount = matrixPairs(months).length;
  const squares = matrixSquares(months);
  const current = squares.find((square) => visited && samePair(square, visited)) ?? squares.at(0);

  const move = (event: KeyboardEvent) => {
    if (!current || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = pairAfterKey(current, months, event.key);
    if (!next) return;
    event.preventDefault();
    setVisited(next);
    grid.current?.querySelector<HTMLElement>(`[data-pair="${next.join("-")}"]`)?.focus();
  };

  // What makes a square, or a month with its title, a button.
  const trigger = (pair: MatrixPair) => ({
    handle: popup,
    payload: pair.join("-"),
    "data-pair": pair.join("-"),
    tabIndex: current && samePair(current, pair) ? 0 : -1,
    onFocus: () => setVisited(pair),
  });

  return (
    <>
      <table
        ref={grid}
        role={current ? "grid" : undefined}
        aria-label={`Matrix of ${year}`}
        onKeyDown={current ? move : undefined}
        className='w-full table-fixed border-collapse matrix-side'
      >
        <colgroup>
          {ALL.map((month) => (
            <col key={month} className='w-(--side)' />
          ))}
          <col />
        </colgroup>
        <tbody>
          {ALL.map((later) => {
            const book = matrix.books.find(({ month }) => month === later)?.book;
            const own = (
              <>
                <span
                  aria-hidden
                  style={book ? monthColors(later) : undefined}
                  className={cn(
                    SQUARE,
                    "flex size-(--side) shrink-0 items-center justify-center border-t border-r border-merino-400",
                    later === 1 && "border-l",
                    later === ALL.length && "border-b",
                    book ? "font-bold" : "text-muted-foreground",
                  )}
                >
                  {nameOf(later)}
                </span>
                <span aria-hidden className='min-w-0 truncate pl-1.5 text-base leading-none @4xl:pl-2 @4xl:text-lg @4xl:leading-none'>
                  {book?.title}
                </span>
              </>
            );
            return (
              <tr key={later}>
                {ALL.slice(0, later - 1).map((earlier) => {
                  const pair: MatrixPair = [earlier, later];
                  const isPair = book !== undefined && months.includes(earlier);
                  const winner = isPair ? winnerOf(matrix, pair) : undefined;
                  return (
                    <td
                      key={earlier}
                      style={winner ? monthColors(winner) : undefined}
                      className={cn(SQUARE, "h-(--side) border border-merino-400 p-0", isPair && !winner && "bg-card")}
                    >
                      {isPair ? (
                        <PopoverTrigger {...trigger(pair)} aria-label={pairLabel(matrix, pair)} className={cn(BUTTON, winner ? ON_COLOR : ON_PAPER, "size-full justify-center")}>
                          {winner ? nameOf(winner) : <span className='text-muted-foreground'>?</span>}
                        </PopoverTrigger>
                      ) : (
                        <span className='sr-only'>No book yet</span>
                      )}
                    </td>
                  );
                })}
                {/* Its square and the rest of the row, for the title. */}
                <th scope='row' colSpan={ALL.length + 2 - later} className='h-(--side) p-0 text-left font-normal'>
                  {book ? (
                    <PopoverTrigger {...trigger([later, later])} className={cn(BUTTON, ON_PAPER, "max-w-full rounded-r-sm pr-1")}>
                      {/* Text, not a label, so it names the row too. */}
                      <span className='sr-only'>{pairLabel(matrix, [later, later])}</span>
                      {own}
                    </PopoverTrigger>
                  ) : (
                    <>
                      <span className='sr-only'>{MONTHS[later - 1]}: no book yet</span>
                      <span className='flex'>{own}</span>
                    </>
                  )}
                </th>
              </tr>
            );
          })}
        </tbody>
        {pairCount > 0 && (
          <tfoot>
            <tr>
              {ALL.map((month) => {
                const wins = matrix.places.find((one) => one.month === month)?.wins;
                return (
                  <td
                    key={month}
                    style={wins === undefined ? undefined : monthColors(month)}
                    className={cn(SQUARE, "h-(--side) border border-t-2 border-merino-400 p-0 text-center font-bold")}
                  >
                    {wins !== undefined && <span className='sr-only'>{MONTHS[month - 1]}: </span>}
                    {wins}
                  </td>
                );
              })}
              <th scope='row' className='p-0 pl-1.5 text-left text-base leading-none font-normal @4xl:pl-2 @4xl:text-lg @4xl:leading-none'>
                wins
              </th>
            </tr>
          </tfoot>
        )}
      </table>
      <p className='mt-0.5 mb-1 text-center text-base leading-5 @4xl:mt-3 @4xl:mb-3 @4xl:text-lg'>
        {pairCount > 0 ? (
          `${matrix.choices.length} of ${pairCount} chosen`
        ) : (
          <Link href={journalPath(year, "favorites")} className='rounded-sm underline underline-offset-4 focus-ring'>
            Pick the books of two months first
          </Link>
        )}
      </p>
      {matrix.choices.length > 0 && <MatrixRanking matrix={matrix} isDone={matrix.choices.length === pairCount} />}
      <Popover handle={popup}>
        {({ payload }) => {
          const pair = squares.find((one) => one.join("-") === payload);
          const books = matrix.books.filter(({ month }) => pair?.includes(month));
          return (
            <PopoverContent className='w-64'>
              {pair && books.length === 1 && <MonthBook month={books[0].month} book={books[0].book} />}
              {pair && books.length === 2 && <PairChoice year={year} books={books} winner={winnerOf(matrix, pair)} onDone={() => popup.close()} />}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
