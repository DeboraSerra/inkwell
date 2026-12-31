import { OTHER_GENRE_BAND } from "@/server/stats/mosaic.rules";
import { PIECES } from "@/server/stats/booktris.rules";
import { bandColor } from "@/lib/mosaic-key";
import type { Cell } from "@/types/booktris.type";
import { cn } from "cn";

export const SIDE = 10;

// The genre's color on the mosaic.
const colorOf = (kind: number) => bandColor("genre", kind === PIECES.length - 1 ? OTHER_GENRE_BAND : kind);

// A piece's squares, each with its outline, wherever they are in the drawing.
export const PieceCells = ({ kind, cells }: Readonly<{ kind: number; cells: readonly Cell[] }>) => (
  <path
    d={cells.map(([column, row]) => `M${column * SIDE} ${row * SIDE}h${SIDE}v${SIDE}h-${SIDE}z`).join("")}
    style={{ fill: colorOf(kind) }}
    className='stroke-foreground'
    strokeWidth='0.9'
    strokeLinejoin='round'
  />
);

// A piece on its own, as big as its squares.
export const Piece = ({ kind, className }: Readonly<{ kind: number; className?: string }>) => {
  const cells = PIECES[kind];
  const columns = Math.max(...cells.map(([column]) => column)) + 1;
  const rows = Math.max(...cells.map(([, row]) => row)) + 1;
  return (
    <svg
      aria-hidden
      viewBox={`-0.5 -0.5 ${columns * SIDE + 1} ${rows * SIDE + 1}`}
      style={{ width: `calc(var(--cell) * ${columns})`, height: `calc(var(--cell) * ${rows})` }}
      className={cn("shrink-0", className)}
    >
      <PieceCells kind={kind} cells={cells} />
    </svg>
  );
};
