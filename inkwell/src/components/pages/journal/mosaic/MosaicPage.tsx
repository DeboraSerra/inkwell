"use client";

import { Popover, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import {
  bandColor,
  squareAfterKey,
  squareDetails,
  squareLabel,
} from "@/lib/mosaic-key";
import { MOSAIC_COLUMNS, MOSAIC_PER_PAGE } from "@/server/stats/mosaic.rules";
import type { MosaicBands, MosaicSquare } from "@/types/stats.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";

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

const colorOf = (detail: keyof MosaicBands, band: number | null | undefined) =>
  typeof band === "number" ? bandColor(detail, band) : "var(--background)";

// The book of a square, and what its colors stand for.
const SquareInfo = ({ square }: Readonly<{ square: MosaicSquare }>) => (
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
  </>
);

// A page of the mosaic (11f3): always full of squares, and each book finished
// colors the next one, by the key. A detail that isn't known stays blank. On a
// phone it's no taller than the page, which its width alone could make it.
// Hovering or tapping a square says which book it is and its details (11f4). The
// squares are one stop for the keyboard, moved through with the arrows, so they
// don't turn the page there.
export const MosaicPage = ({
  year,
  squares,
  finished,
}: Readonly<{ year: number; squares: MosaicSquare[]; finished: number }>) => {
  // One popup for all the squares.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  // Only hovered, the popup lets the mouse through to the squares under it. A
  // click or a tap holds it on that square, so its link can be reached.
  const [held, setHeld] = useState<string>();
  const [visited, setVisited] = useState(0);
  const grid = useRef<HTMLTableElement>(null);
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
    <div className='relative mx-auto aspect-804/1104 w-[min(100%,calc((28rem+var(--page-extra))*804/1104))] @4xl:w-full'>
      <svg
        aria-hidden
        viewBox={`-2 -2 ${MOSAIC_COLUMNS * SIDE + 4} ${ROWS.length * SIDE + 4}`}
        className='absolute inset-0 size-full stroke-foreground'
        strokeWidth='2'
        strokeLinejoin='round'
      >
        {Array.from({ length: MOSAIC_PER_PAGE }, (_, place) => {
          const square = squares.at(place);
          return (
            <g
              key={square?.id ?? place}
              data-filled={square ? "" : undefined}
              transform={`translate(${(place % MOSAIC_COLUMNS) * SIDE} ${Math.floor(place / MOSAIC_COLUMNS) * SIDE})`}
            >
              {TRIANGLES.map(({ detail, shape }) => (
                <path
                  key={detail}
                  d={shape}
                  style={{ fill: colorOf(detail, square?.bands[detail]) }}
                />
              ))}
            </g>
          );
        })}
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
                        aria-label={squareLabel(square)}
                        className='absolute inset-0 cursor-pointer transition-shadow shadow-foreground/50 hover:shadow-[0_1px_8px_1px] data-popup-open:shadow-[0_1px_8px_1px] focus-ring focus-visible:ring-inset motion-reduce:transition-none'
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
      <Popover
        handle={popup}
        onOpenChange={(isOpen, details) => {
          if (held && details.reason === "trigger-hover") details.cancel();
          else if (!isOpen) setHeld(undefined);
        }}
      >
        {({ payload }) => {
          const square = squares.find(({ id }) => id === payload);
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
                  {square && <SquareInfo square={square} />}
                </PopoverPrimitive.Popup>
              </PopoverPrimitive.Positioner>
            </PopoverPrimitive.Portal>
          );
        }}
      </Popover>
    </div>
  );
};
