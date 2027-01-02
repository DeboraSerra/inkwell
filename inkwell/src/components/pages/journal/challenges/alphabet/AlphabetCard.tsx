import { BookCover } from "@/components/common/BookCover";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { nothingFits, squareLabel } from "@/lib/challenge-squares";
import { popDelay, popsSooner } from "@/lib/goal-celebration";
import type { Challenge, ChallengeSquare } from "@/types/challenges.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { useRef, useState } from "react";
import { Finale } from "../../Finale";
import { SquareInfo } from "@/components/common/SquareInfo";

const Cover = ({
  asks,
  read,
}: Readonly<{ asks: string; read: ChallengeSquare["read"] }>) =>
  read ? (
    <>
      <BookCover
        src={read.coverUrl}
        title={read.title}
        isTitleLarge
        className='size-full rounded-none'
        width={64}
        height={96}
      />
      <span className='absolute top-0 left-0 rounded-br-md border-r border-b border-foreground bg-background px-1.5 text-lg leading-5 font-bold'>
        {asks}
      </span>
    </>
  ) : (
    <span className='text-4xl text-muted-foreground'>{asks}</span>
  );

const Title = ({
  asks,
  read,
}: Readonly<{ asks: string; read: ChallengeSquare["read"] }>) => (
  <>
    <span
      className={cn(
        "w-5 shrink-0 text-2xl leading-none",
        read ? "font-bold" : "text-muted-foreground",
      )}
    >
      {asks}
    </span>
    <span className='min-h-6 min-w-0 flex-1 truncate border-b border-foreground/35 text-left'>
      {read?.title}
    </span>
  </>
);

// The 26 letters (11g2), as the covers of their books or as a list of titles.
// Clicking one, never only hovering it, says its book or suggests some. With all of them
// filled, they pop up one by one and end in fireworks, each time the page opens.
export const AlphabetCard = ({
  challenge,
  isPast,
}: Readonly<{ challenge: Challenge; isPast?: boolean }>) => {
  const { id, look, squares, filled } = challenge;
  // One popup for all the letters.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const list = useRef<HTMLOListElement>(null);
  const isFull = filled === squares.length;
  const phase = useCelebration(isFull, list);
  const hasCovers = look === "COVERS";
  const Look = hasCovers ? Cover : Title;

  return (
    <>
      {isFull && phase === "playing" && (
        <Finale kind='fireworks' sooner={popsSooner(squares.length)} />
      )}
      <ol
        ref={list}
        data-celebration={phase}
        className={cn(
          "group/card mx-auto",
          isFull && "data-[celebration=playing]:animate-mosaic-fade",
          hasCovers
            ? "flex flex-wrap justify-center w-[min(100%,calc((25rem+var(--page-extra))*0.555))] gap-1.5 @4xl:w-[min(100%,calc((26rem+var(--page-extra))*0.8))] @4xl:gap-2"
            : "grid h-[calc(24.25rem+var(--page-extra))] @4xl:h-[calc(26rem+var(--page-extra))] grid-flow-col grid-cols-2 grid-rows-13 gap-x-4",
        )}
      >
        {squares.map((square, index) => (
          <li
            key={square.place}
            style={{ animationDelay: `${popDelay(index, squares.length)}ms` }}
            className={cn(
              "min-w-0 group-data-[celebration=playing]/card:animate-square-pop motion-safe:group-data-[celebration=waiting]/card:opacity-0",
              // Five in a row, or six, less their gaps. The last row is centered.
              hasCovers &&
                "w-[calc((100%-1.5rem)/5)] @4xl:w-[calc((100%-2.5rem)/6)]",
            )}
          >
            <PopoverTrigger
              handle={popup}
              payload={square.place}
              className={cn(
                "relative flex w-full cursor-pointer items-center focus-ring",
                hasCovers
                  ? "aspect-2/3 justify-center overflow-hidden rounded-sm border border-foreground transition-shadow shadow-foreground/50 hover:shadow-[0_1px_8px_1px] data-popup-open:shadow-[0_1px_8px_1px] motion-reduce:transition-none"
                  : "h-full gap-1.5 rounded-sm hover:bg-anzac-300/25 data-popup-open:bg-anzac-300/25",
              )}
            >
              {/* Text, not a label, which would have to match what is drawn. */}
              <span className='sr-only'>{squareLabel(square)}</span>
              <span aria-hidden className='contents'>
                <Look asks={square.asks} read={square.read} />
              </span>
            </PopoverTrigger>
          </li>
        ))}
      </ol>
      <Popover handle={popup}>
        {({ payload }) => {
          const square = squares.find(({ place }) => place === payload);
          return (
            <PopoverContent className='max-h-(--available-height) w-64 overflow-y-auto'>
              {square && (
                <SquareInfo
                  challengeId={id}
                  square={square}
                  isPast={isPast}
                  isCover={hasCovers}
                  nothing={nothingFits("ALPHABET", square.asks)}
                />
              )}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
