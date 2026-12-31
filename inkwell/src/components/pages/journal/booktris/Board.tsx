"use client";

import { PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { useSquarePopup } from "@/hooks/use-square-popup";
import { pieceAfterKey, pieceOutline } from "@/lib/booktris-board";
import { BOARD_COLUMNS, BOARD_ROWS } from "@/server/stats/booktris.rules";
import type { FallenPiece } from "@/types/booktris.type";
import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { Finale } from "../Finale";
import { SquarePopup } from "../SquarePopup";
import { PieceCells, Piece, SIDE } from "./Piece";

const LINES = [
  ...Array.from({ length: BOARD_COLUMNS + 1 }, (_, column) => `M${column * SIDE} 0V${BOARD_ROWS * SIDE}`),
  ...Array.from({ length: BOARD_ROWS + 1 }, (_, row) => `M0 ${row * SIDE}H${BOARD_COLUMNS * SIDE}`),
].join("");

const genreOf = ({ read }: FallenPiece) => read.genre ?? "No genre";

// The pieces on the board. The last one falls again each time the page opens, and then there
// are fireworks if the stack is done, until the next book starts another. Hovering
// or tapping one says which book it is, and they're one stop for the keyboard, moved through
// with the arrows, as on the mosaic.
export const Board = ({
  year,
  pieces,
  isDone,
  done,
  finished,
}: Readonly<{ year: number; pieces: FallenPiece[]; isDone: boolean; done: number; finished: number }>) => {
  const popup = useSquarePopup();
  const [visited, setVisited] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const phase = useCelebration(pieces.length > 0, board);
  const current = Math.min(visited, pieces.length - 1);

  const move = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = pieceAfterKey(current, pieces.length, event.key);
    if (next === undefined) return;
    event.preventDefault();
    setVisited(next);
    board.current?.querySelector<HTMLElement>(`[data-place="${next}"]`)?.focus();
  };

  return (
    <div className='flex h-full shrink-0 flex-col justify-between'>
      {/* On the page itself, so they're over all of it. */}
      {isDone && phase === "playing" && <Finale kind='fireworks' />}
      <div
        ref={board}
        data-celebration={phase}
        style={{ aspectRatio: `${BOARD_COLUMNS} / ${BOARD_ROWS}` }}
        className='group/board relative h-[calc(100%-1.75rem)]'
      >
        <svg
          aria-hidden
          viewBox={`-0.5 -0.5 ${BOARD_COLUMNS * SIDE + 1} ${BOARD_ROWS * SIDE + 1}`}
          className='absolute inset-0 size-full bg-background'
        >
          <path d={LINES} className='fill-none stroke-foreground/45' strokeWidth='0.6' />
          {pieces.map(({ read, kind, cells }, index) => (
            <g
              key={read.id}
              data-piece
              style={{ "--fall": `-${(Math.max(...cells.map(([, row]) => row)) + 1) * SIDE}px` } as React.CSSProperties}
              className={
                index === pieces.length - 1
                  ? "group-data-[celebration=playing]/board:animate-piece-fall motion-safe:group-data-[celebration=waiting]/board:opacity-0"
                  : undefined
              }
            >
              <PieceCells kind={kind} cells={cells} />
            </g>
          ))}
          <rect width={BOARD_COLUMNS * SIDE} height={BOARD_ROWS * SIDE} className='fill-none stroke-foreground' strokeWidth='1.2' />
        </svg>
        {/* Over the drawing, a button as big as each piece and cut to its shape. */}
        <ul aria-label={`Booktris of ${year}: ${finished} ${finished === 1 ? "book" : "books"} finished`} onKeyDown={move}>
          {pieces.map((piece, index) => {
            const { box, shape } = pieceOutline(piece.cells);
            return (
              <li key={piece.read.id} style={box} className='pointer-events-none absolute'>
                <PopoverTrigger
                  handle={popup.handle}
                  payload={piece.read.id}
                  openOnHover
                  delay={100}
                  data-place={index}
                  tabIndex={index === current ? 0 : -1}
                  onFocus={() => setVisited(index)}
                  onClick={() => popup.toggle(piece.read.id)}
                  aria-label={`${piece.read.book.title}. ${genreOf(piece)}`}
                  style={{ clipPath: shape }}
                  className='pointer-events-auto absolute inset-0 cursor-pointer outline-none hover:bg-foreground/20 focus-visible:bg-foreground data-popup-open:bg-foreground/20 focus-visible:data-popup-open:bg-foreground'
                />
              </li>
            );
          })}
        </ul>
        <SquarePopup popup={popup}>
          {(payload) => {
            const piece = pieces.find(({ read }) => read.id === payload);
            return (
              piece && (
                <>
                  <PopoverTitle className='wrap-anywhere'>
                    <Link href={`/books/${piece.read.book.id}`} className='rounded-sm underline-offset-4 hover:underline focus-ring'>
                      {piece.read.book.title}
                    </Link>
                  </PopoverTitle>
                  <p className='flex items-center gap-2 text-muted-foreground [--cell:0.5rem]'>
                    <Piece kind={piece.kind} /> {genreOf(piece)}
                  </p>
                </>
              )
            );
          }}
        </SquarePopup>
      </div>
      <p className='text-center text-lg leading-none whitespace-nowrap'>
        {isDone ? (
          <span className='font-bold'>Stack {done} finished!</span>
        ) : (
          <>
            Stacks finished: <span className='font-bold'>{done}</span>
          </>
        )}
      </p>
    </div>
  );
};
