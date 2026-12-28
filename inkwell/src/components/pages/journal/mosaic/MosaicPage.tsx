"use client";

import { Popover, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { bannerDelay, popDelay, popsSooner } from "@/lib/goal-celebration";
import {
  bandColor,
  goalText,
  squareAfterKey,
  squareDetails,
  squareLabel,
} from "@/lib/mosaic-key";
import {
  MOSAIC_COLUMNS,
  MOSAIC_PER_PAGE,
  goalPlace,
  mosaicFinale,
} from "@/server/stats/mosaic.rules";
import type { MosaicBands, MosaicSquare } from "@/types/stats.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { Star } from "lucide-react";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { Finale } from "../Finale";

const SIDE = 100;
const ROWS = Array.from(
  { length: MOSAIC_PER_PAGE / MOSAIC_COLUMNS },
  (_, row) => row,
);
const COLUMNS = Array.from({ length: MOSAIC_COLUMNS }, (_, column) => column);
const TRIANGLES: { detail: keyof MosaicBands; shape: string }[] = [
  { detail: "month", shape: "M0 0L50 50L0 100Z" },
  { detail: "days", shape: "M0 0H100L50 50Z" },
  { detail: "pages", shape: "M100 0V100L50 50Z" },
  { detail: "genre", shape: "M0 100L50 50L100 100Z" },
];

// Every square still blank: the sides, then the diagonals, each in one stroke.
const BLANK = [
  ...Array.from(
    { length: MOSAIC_COLUMNS + 1 },
    (_, column) => `M${column * SIDE} 0V${ROWS.length * SIDE}`,
  ),
  ...Array.from(
    { length: ROWS.length + 1 },
    (_, row) => `M0 ${row * SIDE}H${MOSAIC_COLUMNS * SIDE}`,
  ),
  ...ROWS.flatMap((row) =>
    COLUMNS.map((column) => {
      const [x, y] = [column * SIDE, row * SIDE];
      return `M${x} ${y}l${SIDE} ${SIDE}M${x + SIDE} ${y}l-${SIDE} ${SIDE}`;
    }),
  ),
].join("");

const colorOf = (detail: keyof MosaicBands, band: number | null) =>
  band === null ? "var(--background)" : bandColor(detail, band);

// The same color, stronger, for the book that reached the goal.
const stronger = (color: string) =>
  `oklch(from ${color} calc(l - 0.05) calc(c * 1.4) h)`;

// Moved to a square's place on the page.
const placeOf = (index: number) =>
  `translate(${(index % MOSAIC_COLUMNS) * SIDE} ${Math.floor(index / MOSAIC_COLUMNS) * SIDE})`;

// Out of sight until the page has landed, then popping up in turn.
const POP =
  "origin-center [transform-box:fill-box] group-data-[celebration=playing]/mosaic:animate-square-pop motion-safe:group-data-[celebration=waiting]/mosaic:opacity-0";

// The book of a square, and what its colors stand for. `goal` only for the one
// that reached it.
const SquareInfo = ({
  square,
  goal,
}: Readonly<{ square: MosaicSquare; goal?: number }>) => (
  <>
    <PopoverTitle className='wrap-anywhere'>
      <Link
        href={`/books/${square.book.id}`}
        className='rounded-sm underline-offset-4 hover:underline focus-ring'
      >
        {square.book.title}
      </Link>
    </PopoverTitle>
    <dl className='flex flex-col gap-1'>
      {squareDetails(square).map(({ detail, name, value }) => (
        <div key={detail} className='flex items-center gap-2'>
          <dt className='flex shrink-0 items-center gap-2 text-muted-foreground'>
            {name}
          </dt>
          <dd className='flex items-center gap-2 ml-auto min-w-0 text-right wrap-anywhere'>
            {value}
            <span
              aria-hidden
              style={{ backgroundColor: colorOf(detail, square.bands[detail]) }}
              className='size-3.5 border border-foreground'
            />
          </dd>
        </div>
      ))}
    </dl>
    {goal !== undefined && (
      <p className='flex items-center gap-2 border-t pt-2'>
        <Star aria-hidden className='size-4 fill-anzac-300' />
        {goalText(goal)}
      </p>
    )}
  </>
);

// A page of the mosaic (11f3): always full of squares, and each book finished
// colors the next one, by the key. A detail that isn't known stays blank. On a
// phone it's no taller than the page, which its width alone could make it.
// Hovering or tapping a square says which book it is and its details (11f4). The
// squares are one stop for the keyboard, moved through with the arrows, so they
// don't turn the page there. A full page, or the year's goal until the next book,
// is celebrated each time the page opens: its squares pop up line by line, then
// fireworks, or confetti and a banner. Otherwise it's still. The book that reached
// the goal keeps stronger colors and a shadow (11f5).
export const MosaicPage = ({
  year,
  squares,
  before = 0,
  finished,
  goal,
}: Readonly<{
  year: number;
  squares: MosaicSquare[];
  // How many are on the pages before.
  before?: number;
  finished: number;
  // The year's goal of books, when it has one.
  goal: number | null;
}>) => {
  // One popup for all the squares.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  // Only hovered, the popup lets the mouse through to the squares under it. A
  // click or a tap holds it on that square, so its link can be reached.
  const [held, setHeld] = useState<string>();
  const [visited, setVisited] = useState(0);
  const grid = useRef<HTMLTableElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const finale = mosaicFinale(squares.length, finished, goal);
  const phase = useCelebration(finale !== null, drawing);
  const goalIndex = goalPlace(before, squares.length, goal);
  const goalOf = (index: number) =>
    index === goalIndex && goal !== null ? goal : undefined;
  const pop = (index: number) => ({
    animationDelay: `${popDelay(index, squares.length)}ms`,
  });
  const current = Math.min(visited, squares.length - 1);

  const move = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const next = squareAfterKey(current, squares.length, event.key);
    if (next === undefined) return;
    event.preventDefault();
    setVisited(next);
    grid.current?.querySelector<HTMLElement>(`[data-place="${next}"]`)?.focus();
  };

  return (
    <>
      {/* On the page itself, so it's over all of it. */}
      {finale && phase === "playing" && (
        <Finale kind={finale} sooner={popsSooner(squares.length)} />
      )}
      <div
        ref={drawing}
        data-celebration={phase}
        className='group/mosaic relative mx-auto aspect-804/1104 w-[min(100%,calc((28rem+var(--page-extra))*804/1104))] @4xl:w-full'
      >
        <svg
          aria-hidden
          viewBox={`-2 -2 ${MOSAIC_COLUMNS * SIDE + 4} ${ROWS.length * SIDE + 4}`}
          className={cn(
            "absolute inset-0 size-full stroke-foreground",
            finale === "fireworks" &&
              "group-data-[celebration=playing]/mosaic:animate-mosaic-fade",
          )}
          strokeWidth='2'
          strokeLinejoin='round'
        >
          <rect
            width={MOSAIC_COLUMNS * SIDE}
            height={ROWS.length * SIDE}
            className='fill-background'
          />
          <path d={BLANK} className='fill-none' />
          {squares.map((square, index) => (
            <g
              key={square.id}
              data-filled
              data-goal={index === goalIndex ? "" : undefined}
              transform={placeOf(index)}
            >
              {/* Its own group: an animated transform would replace the place. */}
              <g style={pop(index)} className={POP}>
                {TRIANGLES.map(({ detail, shape }) => (
                  <path
                    key={detail}
                    d={shape}
                    style={{
                      fill:
                        index === goalIndex && square.bands[detail] !== null
                          ? stronger(colorOf(detail, square.bands[detail]))
                          : colorOf(detail, square.bands[detail]),
                    }}
                  />
                ))}
              </g>
            </g>
          ))}
        </svg>
        {/* Over the drawing, a cell on each square. */}
        <table
          ref={grid}
          role={squares.length > 0 ? "grid" : undefined}
          aria-label={`Mosaic of ${year}: ${finished} ${finished === 1 ? "book" : "books"} finished`}
          onKeyDown={squares.length > 0 ? move : undefined}
          className='absolute inset-0 size-full table-fixed border-collapse'
        >
          <tbody>
            {ROWS.map((row) => (
              <tr key={row}>
                {COLUMNS.map((column) => {
                  const place = row * MOSAIC_COLUMNS + column;
                  const square = squares.at(place);
                  return (
                    <td key={column} className='relative p-0'>
                      {square ? (
                        <PopoverTrigger
                          handle={popup}
                          payload={square.id}
                          openOnHover
                          delay={100}
                          data-place={place}
                          tabIndex={place === current ? 0 : -1}
                          onFocus={() => setVisited(place)}
                          onClick={() =>
                            setHeld(held === square.id ? undefined : square.id)
                          }
                          aria-label={squareLabel(square, goalOf(place))}
                          className={cn(
                            "absolute inset-0 cursor-pointer transition-shadow shadow-foreground/50 hover:shadow-[0_1px_8px_1px] data-popup-open:shadow-[0_1px_8px_1px] focus-ring focus-visible:ring-inset motion-reduce:transition-none",
                            place === goalIndex &&
                              "group-data-[celebration=done]/mosaic:shadow-[0_2px_10px_3px]",
                          )}
                        />
                      ) : (
                        <span className='sr-only'>Not read yet</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {/* Under the squares, in the page's margin, so it takes no room, and
            over the confetti. */}
        {finale === "confetti" && (
          <p
            style={{ animationDelay: `${bannerDelay(squares.length)}ms` }}
            className='pointer-events-none absolute top-full left-1/2 z-30 -ml-26 flex h-6 w-52 items-center justify-center bg-anzac-300 text-lg leading-none font-bold text-foreground [clip-path:polygon(0_0,100%_0,96%_50%,100%_100%,0_100%,4%_50%)] group-data-[celebration=playing]/mosaic:animate-goal-banner motion-safe:group-data-[celebration=waiting]/mosaic:opacity-0'
          >
            Goal reached: {goal} {goal === 1 ? "book" : "books"}
          </p>
        )}
        <Popover
          handle={popup}
          onOpenChange={(isOpen, details) => {
            if (held && details.reason === "trigger-hover") details.cancel();
            else if (!isOpen) setHeld(undefined);
          }}
        >
          {({ payload }) => {
            const index = squares.findIndex(({ id }) => id === payload);
            const square = index < 0 ? undefined : squares[index];
            return (
              // Not PopoverContent, whose positioner would still catch the mouse.
              <PopoverPrimitive.Portal>
                <PopoverPrimitive.Positioner
                  sideOffset={4}
                  className={cn("isolate z-50", !held && "pointer-events-none")}
                >
                  <PopoverPrimitive.Popup
                    data-slot='popover-content'
                    className={cn(
                      "flex w-64 flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
                      !held && "pointer-events-none",
                    )}
                  >
                    {square && (
                      <SquareInfo square={square} goal={goalOf(index)} />
                    )}
                  </PopoverPrimitive.Popup>
                </PopoverPrimitive.Positioner>
              </PopoverPrimitive.Portal>
            );
          }}
        </Popover>
      </div>
    </>
  );
};
