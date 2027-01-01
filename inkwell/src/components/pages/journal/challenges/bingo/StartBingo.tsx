import { bingoSquares } from "@/server/challenges/bingo.rules";
import { dealBingo } from "@/server/challenges/challenge.controller";
import type { BingoDeal, DealtBingo } from "@/types/challenges.type";
import type { ReactNode } from "react";
import { StartCardDialog } from "../StartCardDialog";
import { BingoCard } from "./BingoCard";

// A new bingo card, seen before starting it (11g4), each with a shape of its own.
// `children` is the line that opens it.
export const StartBingo = ({
  year,
  isStarting,
  onStart,
  className,
  children,
}: Readonly<{ year: number; isStarting: boolean; onStart: (card: BingoDeal) => void; className: string; children: ReactNode }>) => (
  <StartCardDialog<DealtBingo>
    title='Your bingo card'
    description='Shuffle until you like it. Once started, its squares stay the same.'
    isStarting={isStarting}
    deal={() => dealBingo(year)}
    onStart={({ prompts, shape }) => onStart({ prompts, shape })}
    spoken={({ prompts }) => `A card starting with ${prompts.slice(0, 3).join(", ")}.`}
    note={({ fillable, prompts }) => `Your TBR can fill ${fillable} of ${prompts.length} squares`}
    trigger={children}
    className={className}
  >
    {(card) => (
      <BingoCard squares={bingoSquares(card?.prompts ?? []).map((square) => ({ ...square, read: null }))} shape={card?.shape ?? "HEART"} className='h-88' />
    )}
  </StartCardDialog>
);
