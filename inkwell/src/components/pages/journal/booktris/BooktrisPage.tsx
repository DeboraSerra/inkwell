import { booktris, PIECES, pieceGenres } from "@/server/stats/booktris.rules";
import type { Mosaic } from "@/types/stats.type";
import { cn } from "cn";
import { Board } from "./Board";
import { Piece } from "./Piece";

// Booktris (F29), as in the picture the user chose: each genre's piece on the left, and the
// board on the right, where the year's finished books stack up to the top.
export const BooktrisPage = ({ year, mosaic }: Readonly<{ year: number; mosaic: Mosaic }>) => {
  const genres = pieceGenres(mosaic.genres);
  const { pieces, isDone, done } = booktris(mosaic);
  const key = [...genres.map((name, kind) => ({ name, kind })), { name: "Other", kind: PIECES.length - 1 }];
  return (
    <div className='group/booktris mx-auto flex h-[calc(28rem+var(--page-extra))] max-w-md justify-between gap-3 @4xl:h-[calc(30rem+var(--page-extra))] @4xl:gap-6'>
      <ul
        aria-label='Piece of each genre'
        className={cn(
          "flex min-w-0 grow flex-col justify-between text-lg leading-none [--cell:0.6875rem] @max-xs:text-base @max-xs:leading-none @4xl:[--cell:0.875rem] @4xl:text-xl @4xl:leading-none",
          // With the board, behind the fireworks.
          isDone && "group-has-data-[celebration=playing]/booktris:animate-mosaic-fade",
        )}
      >
        {key.map(({ name, kind }) => (
          <li key={kind} className='flex min-w-0 flex-col items-start gap-1 @4xl:grow @4xl:flex-row @4xl:items-center @4xl:gap-3'>
            <span className='flex shrink-0 @4xl:w-14'>
              <Piece kind={kind} />
            </span>
            <span className='min-w-0'>{name}</span>
          </li>
        ))}
      </ul>
      <Board year={year} pieces={pieces} isDone={isDone} done={done} finished={mosaic.squares.length} />
    </div>
  );
};
