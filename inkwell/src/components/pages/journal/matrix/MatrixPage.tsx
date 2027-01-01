"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { useIsExample } from "@/hooks/use-is-example";
import { useToday } from "@/hooks/useToday";
import { popDelay, popsSooner } from "@/lib/goal-celebration";
import { samePair } from "@/lib/matrix-pairs";
import {
  matrixSquares,
  monthColors,
  pairAfterKey,
  pairLabel,
  winnerOf,
} from "@/lib/matrix-squares";
import { MONTHS, shortMonth } from "@/lib/month-names";
import { hasWinner, matrixPairs } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixPair } from "@/types/matrix.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { type KeyboardEvent, useRef, useState } from "react";
import { Finale } from "../Finale";
import { MatrixRanking } from "./MatrixRanking";
import { MonthBook } from "./MonthBook";
import { PairAfterPair } from "./PairAfterPair";

const ALL = MONTHS.map((_, index) => index + 1);
// Three letters for every month, to fit its square.
const nameOf = (month: number) => shortMonth(MONTHS[month - 1]).slice(0, 3);

const SQUARE =
  "text-sm leading-none whitespace-nowrap @max-xs:text-[0.6875rem] @max-xs:leading-none @4xl:text-base @4xl:leading-none";
const BUTTON =
  "flex cursor-pointer items-center focus-ring focus-visible:ring-inset";
const ON_PAPER = "data-popup-open:bg-anzac-300/40 hover:bg-anzac-300/40";
// In the text's color, which shows on every month's.
const ON_COLOR =
  "inset-ring-current hover:inset-ring-1 focus-visible:ring-current";

const POP =
  "group-data-[celebration=playing]/matrix:animate-square-pop motion-safe:group-data-[celebration=waiting]/matrix:opacity-0";
// Where a square is, by its row and column from 0, from the first row's only one.
const squareIndex = (column: number, row: number) =>
  (row * (row + 1)) / 2 + column;

// The year's matrix (11h4), as the user's paper one: a row for each month, or in a past year
// for each with a finished book to pick from (asked by the user), ending in its
// own square and its book, and in the others the month whose book was liked more. The last row counts
// each one's wins. Clicking a square chooses between its two books, and clicking a month
// shows its book. The squares are one stop for the keyboard, moved through with the arrows,
// so they don't turn the page there. Once the year has a winner, the squares pop up and end in
// fireworks each time the page opens, as on a full challenge (asked by the user).
export const MatrixPage = ({
  year,
  matrix,
  isPast = false,
}: Readonly<{ year: number; matrix: Matrix; isPast?: boolean }>) => {
  // One popup for all the months.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const [visited, setVisited] = useState<MatrixPair>();
  // Kept while the dialog closes, which still shows it.
  const [chosen, setChosen] = useState<MatrixPair>();
  const [isChoosing, setIsChoosing] = useState(false);
  const grid = useRef<HTMLTableElement>(null);
  // Nothing to choose there, so its squares aren't buttons, and each month is a stop.
  const isExample = useIsExample();
  const months = matrix.books.map(({ month }) => month);
  // Those with a row and a column.
  const shown = isPast ? matrix.available : ALL;
  const pairCount = matrixPairs(months).length;
  // Every square with the row of wins, which pop up one after another.
  const squareCount = (shown.length * (shown.length + 3)) / 2;
  const popStyle = (index: number) => ({
    animationDelay: `${popDelay(index, squareCount)}ms`,
  });
  const isWon = hasWinner(matrix, year, useToday());
  // The dialog covers the page, which waits for it to close.
  const phase = useCelebration(isWon && !isChoosing, grid);
  const squares = matrixSquares(months);
  const current = isExample
    ? undefined
    : (squares.find((square) => visited && samePair(square, visited)) ??
      squares.at(0));

  const move = (event: KeyboardEvent) => {
    if (
      !current ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const next = pairAfterKey(current, months, event.key);
    if (!next) return;
    event.preventDefault();
    setVisited(next);
    grid.current
      ?.querySelector<HTMLElement>(`[data-pair="${next.join("-")}"]`)
      ?.focus();
  };

  const choose = (pair: MatrixPair) => {
    setVisited(pair);
    setChosen(pair);
    setIsChoosing(true);
  };

  // What makes a square, or a month with its title, a stop for the keyboard.
  const stop = (pair: MatrixPair) => ({
    "data-pair": pair.join("-"),
    tabIndex: isExample || (current && samePair(current, pair)) ? 0 : -1,
    onFocus: () => setVisited(pair),
  });

  return (
    <>
      {isWon && phase === "playing" && (
        <Finale kind='fireworks' sooner={popsSooner(squareCount)} />
      )}
      <div data-celebration={phase} className='group/matrix'>
        {shown.length > 0 && (
          <table
            ref={grid}
            role={current ? "grid" : undefined}
            aria-label={`Matrix of ${year}`}
            onKeyDown={current ? move : undefined}
            className='w-full table-fixed border-collapse matrix-side group-data-[celebration=playing]/matrix:animate-mosaic-fade'
          >
            <colgroup>
              {shown.map((month) => (
                <col key={month} className='w-(--side)' />
              ))}
              <col />
            </colgroup>
            <tbody>
              {shown.map((later, row) => {
                const book = matrix.books.find(
                  ({ month }) => month === later,
                )?.book;
                const own = (
                  <>
                    <span
                      aria-hidden
                      style={
                        book
                          ? {
                              ...monthColors(later),
                              ...popStyle(squareIndex(row, row)),
                            }
                          : undefined
                      }
                      className={cn(
                        SQUARE,
                        "flex size-(--side) shrink-0 items-center justify-center border-t border-r border-merino-400",
                        row === 0 && "border-l",
                        row === shown.length - 1 && "border-b",
                        book ? cn("font-bold", POP) : "text-muted-foreground",
                      )}
                    >
                      {nameOf(later)}
                    </span>
                    <span
                      aria-hidden
                      className='min-w-0 truncate pl-1.5 text-base leading-none @4xl:pl-2 @4xl:text-lg @4xl:leading-none'
                    >
                      {book?.title}
                    </span>
                  </>
                );
                return (
                  <tr key={later}>
                    {shown.slice(0, row).map((earlier, column) => {
                      const pair: MatrixPair = [earlier, later];
                      const isPair =
                        book !== undefined && months.includes(earlier);
                      const winner = isPair
                        ? winnerOf(matrix, pair)
                        : undefined;
                      return (
                        <td
                          key={earlier}
                          style={
                            winner
                              ? {
                                  ...monthColors(winner),
                                  ...popStyle(squareIndex(column, row)),
                                }
                              : undefined
                          }
                          className={cn(
                            SQUARE,
                            "h-(--side) border border-merino-400 p-0",
                            isPair && !winner && "bg-card",
                            winner && POP,
                          )}
                        >
                          {isPair && isExample && (
                            <>
                              <span className='sr-only'>{pairLabel(matrix, pair)}</span>
                              <span aria-hidden className='flex justify-center'>{winner && nameOf(winner)}</span>
                            </>
                          )}
                          {isPair && !isExample && (
                            <button
                              type='button'
                              {...stop(pair)}
                              aria-haspopup='dialog'
                              onClick={() => choose(pair)}
                              className={cn(
                                BUTTON,
                                winner ? ON_COLOR : ON_PAPER,
                                "relative size-full justify-center",
                              )}
                            >
                              <span className='sr-only'>
                                {pairLabel(matrix, pair)}
                              </span>
                              <span
                                aria-hidden
                                className={cn(
                                  !winner && "text-muted-foreground",
                                )}
                              >
                                {winner ? nameOf(winner) : "?"}
                              </span>
                            </button>
                          )}
                          {!isPair && <span className='sr-only'>No book yet</span>}
                        </td>
                      );
                    })}
                    {/* Its square and the rest of the row, for the title. */}
                    <th
                      scope='row'
                      colSpan={shown.length + 1 - row}
                      className='h-(--side) p-0 text-left font-normal'
                    >
                      {book ? (
                        <PopoverTrigger
                          handle={popup}
                          payload={later}
                          {...stop([later, later])}
                          className={cn(
                            BUTTON,
                            ON_PAPER,
                            "max-w-full rounded-r-sm pr-1",
                          )}
                        >
                          {/* Text, not a label, so it names the row too. */}
                          <span className='sr-only'>
                            {pairLabel(matrix, [later, later])}
                          </span>
                          {own}
                        </PopoverTrigger>
                      ) : (
                        <>
                          <span className='sr-only'>
                            {MONTHS[later - 1]}: no book yet
                          </span>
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
                  {shown.map((month, column) => {
                    const wins = matrix.places.find(
                      (one) => one.month === month,
                    )?.wins;
                    return (
                      <td
                        key={month}
                        style={
                          wins === undefined
                            ? undefined
                            : {
                                ...monthColors(month),
                                ...popStyle(squareIndex(column, shown.length)),
                              }
                        }
                        className={cn(
                          SQUARE,
                          "h-(--side) border border-t-2 border-merino-400 p-0 text-center font-bold",
                          wins !== undefined && POP,
                        )}
                      >
                        {wins !== undefined && (
                          <span className='sr-only'>{MONTHS[month - 1]}: </span>
                        )}
                        {wins}
                      </td>
                    );
                  })}
                  <th
                    scope='row'
                    className='p-0 pl-1.5 text-left text-base leading-none font-normal @4xl:pl-2 @4xl:text-lg @4xl:leading-none'
                  >
                    wins
                  </th>
                </tr>
              </tfoot>
            )}
          </table>
        )}
        {matrix.choices.length > 0 ? (
          <MatrixRanking matrix={matrix} pairCount={pairCount} />
        ) : (
          pairCount > 0 && (
            <p className='mt-2 text-center text-base leading-5 @4xl:mt-3 @4xl:text-lg'>
              0 of {pairCount} chosen
            </p>
          )
        )}
      </div>
      {chosen && (
        <PairAfterPair
          year={year}
          matrix={matrix}
          first={chosen}
          isOpen={isChoosing}
          onClose={() => setIsChoosing(false)}
          focusAfter={() =>
            grid.current?.querySelector<HTMLElement>(
              "[data-pair][tabindex='0']",
            )
          }
        />
      )}
      <Popover handle={popup}>
        {({ payload }) => {
          const shown = matrix.books.find(({ month }) => month === payload);
          return (
            <PopoverContent className='w-64'>
              {shown && <MonthBook month={shown.month} book={shown.book} />}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
