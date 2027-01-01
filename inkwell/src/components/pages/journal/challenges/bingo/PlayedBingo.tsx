import { Popover, PopoverContent } from "@/components/ui/popover";
import { useBingoCelebration } from "@/hooks/use-bingo-celebration";
import { linesSooner, popsSooner } from "@/lib/goal-celebration";
import { nothingFits } from "@/lib/challenge-squares";
import type { BingoLine, Challenge, SquarePopupContent } from "@/types/challenges.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useRef, useState } from "react";
import { Finale } from "../../Finale";
import { AddFinishedBook, ChangeBook } from "../ChangeBook";
import { SquareInfo } from "@/components/common/SquareInfo";
import { BingoCard } from "./BingoCard";
import { BingoLines } from "./BingoLines";

// With the free one.
const SQUARES = 25;

const inWords = new Intl.ListFormat("en");
const namesOf = (lines: readonly BingoLine[]) => inWords.format(lines.map(({ name }) => name));

// A started bingo (11g5). Clicking a square says its book,
// which can be changed once, or suggests some, or takes a finished one. Each time
// the page opens, its lines draw themselves and end in confetti, and a full card is stamped
// again and ends in fireworks, and so does what a book added there just finished. Chosen by the user. `info` is what a
// custom challenge's popup says instead (F26).
export const PlayedBingo = ({ challenge: { id, shape, squares }, isPast, className, info }: Readonly<{ challenge: Challenge; isPast?: boolean; className: string; info?: SquarePopupContent }>) => {
  // One popup for all the squares.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const card = useRef<HTMLDivElement>(null);
  const { isFull, lines, playing, phase, round } = useBingoCelebration(squares, card);
  const isPlaying = phase === "playing";

  return (
    <>
      {isPlaying && <Finale key={round} kind={isFull ? "fireworks" : "confetti"} sooner={isFull ? popsSooner(SQUARES) : linesSooner(playing.length)} />}
      <BingoCard ref={card} squares={squares} shape={shape ?? "HEART"} popup={popup} phase={phase} isFull={isFull} className={className}>
        <BingoLines lines={lines} playing={playing} />
      </BingoCard>
      {lines.length > 0 && <p className='sr-only'>Lines made: {namesOf(lines)}.</p>}
      <p role='status' className='sr-only'>
        {isPlaying && (isFull ? "The whole card is full!" : `Bingo! You made ${namesOf(playing)}.`)}
      </p>
      <Popover handle={popup}>
        {({ payload }) => {
          const square = squares.find(({ place }) => place === payload);
          return (
            <PopoverContent className='max-h-(--available-height) w-64 overflow-y-auto'>
              {square && info?.(square, () => popup.close())}
              {square && !info && (
                <SquareInfo
                  challengeId={id}
                  square={{ ...square, asks: `“${square.asks}”` }}
                  isPast={isPast}
                  isCover={false}
                  nothing={nothingFits("BINGO", square.asks)}
                  finished={!square.isChanged && <AddFinishedBook challengeId={id} place={square.place} onDone={() => popup.close()} />}
                />
              )}
              {square?.read && !info && !square.isChanged && !isPast && <ChangeBook key={square.place} challengeId={id} place={square.place} onDone={() => popup.close()} />}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
