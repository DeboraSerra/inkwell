import { BookCover } from "@/components/common/BookCover";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { nothingFits, squareLabel } from "@/lib/challenge-squares";
import { popDelay, popsSooner } from "@/lib/goal-celebration";
import type { Challenge, ChallengeSquare, SquarePopupContent } from "@/types/challenges.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { useRef, useState } from "react";
import { Finale } from "../../Finale";
import { SquareInfo } from "@/components/common/SquareInfo";

// How much each photo leans, in degrees, as if stuck on by hand.
const LEANS = [-3, 2, -1, 3, -2, 1, 2, -3, 1, -1, 3, -2];

const Photo = ({
  asks,
  read,
}: Readonly<Pick<ChallengeSquare, "asks" | "read">>) => (
  <>
    <span
      aria-hidden
      className='absolute -top-1.5 left-1/2 h-3 w-1/3 -translate-x-1/2 bg-anzac-300/70'
    />
    {read ? (
      <span className='min-h-0 w-full flex-1 overflow-hidden'>
        <BookCover
          src={read.coverUrl}
          title={read.title}
          isTitleLarge
          className='size-full rounded-none'
          width={128}
          height={192}
        />
      </span>
    ) : (
      <span className='flex min-h-0 w-full flex-1 items-center justify-center border border-dashed border-muted-foreground bg-muted text-3xl leading-none text-muted-foreground'>
        ?
      </span>
    )}
    <span className='flex min-h-[2.2em] items-center justify-center text-[max(0.875rem,15cqw)] leading-[1.05]'>
      {/* A slash can end a line, as in "Grumpy/Sunshine". */}
      <span className='line-clamp-3'>{asks.replaceAll("/", "/\u200b")}</span>
    </span>
  </>
);

// A card's tropes as photos taped to the page (11g3), chosen by the user. Clicking
// one says its book, or suggests some. With all of them filled, they pop up one by
// one and end in fireworks, each time the page opens. Also a custom challenge's prompts
// (F26), with an `info` of their own.
export const TropesCard = ({
  challenge: { id, genre, squares, filled },
  isPast,
  info,
}: Readonly<{ challenge: Challenge; isPast?: boolean; info?: SquarePopupContent }>) => {
  // One popup for all the photos.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const list = useRef<HTMLOListElement>(null);
  const isFull = filled === squares.length;
  const phase = useCelebration(isFull, list);

  return (
    <>
      {isFull && phase === "playing" && (
        <Finale kind='fireworks' sooner={popsSooner(squares.length)} />
      )}
      <ol
        ref={list}
        data-celebration={phase}
        className={cn(
          "group/card mx-auto grid h-[calc(26.25rem+var(--page-extra))] max-w-md grid-cols-3 grid-rows-4 gap-x-2 gap-y-2.5 pt-1.5 @4xl:h-[calc(28rem+var(--page-extra))]",
          isFull && "data-[celebration=playing]:animate-mosaic-fade",
        )}
      >
        {squares.map((square, index) => (
          <li
            key={square.place}
            style={{ animationDelay: `${popDelay(index, squares.length)}ms` }}
            className='flex min-h-0 min-w-0 justify-center group-data-[celebration=playing]/card:animate-square-pop motion-safe:group-data-[celebration=waiting]/card:opacity-0'
          >
            <PopoverTrigger
              handle={popup}
              payload={square.place}
              style={{ rotate: `${LEANS[index % LEANS.length]}deg` }}
              className='@container relative flex aspect-7/8 h-full max-w-full cursor-pointer flex-col bg-white p-1 pb-0 text-center shadow-[0_1px_4px] shadow-foreground/30 transition-shadow hover:shadow-[0_2px_10px_1px] hover:shadow-foreground/50 focus-ring data-popup-open:shadow-[0_2px_10px_1px] data-popup-open:shadow-foreground/50 motion-reduce:transition-none'
            >
              {/* Text, not a label, which would have to match what is drawn. */}
              <span className='sr-only'>{squareLabel(square)}</span>
              <span aria-hidden className='contents'>
                <Photo asks={square.asks} read={square.read} />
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
              {square && (info?.(square, () => popup.close()) ?? (
                <SquareInfo
                  challengeId={id}
                  square={square}
                  isPast={isPast}
                  isCover={false}
                  nothing={nothingFits("TROPES", square.asks, genre)}
                />
              ))}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
