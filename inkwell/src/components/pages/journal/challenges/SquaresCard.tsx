import { SquareInfo } from "@/components/common/SquareInfo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { squareLabel } from "@/lib/challenge-squares";
import { popDelay, popsSooner } from "@/lib/goal-celebration";
import type { Challenge, ChallengeSquare, SquarePopupContent } from "@/types/challenges.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { type ReactNode, useRef, useState } from "react";
import { Finale } from "../Finale";

// A card's squares, each drawn by `children`. Clicking one says its book, or suggests some.
// With all of them filled, they pop up one by one and end in fireworks, each time the page
// opens. `nothing` is said when no TBR book fits one, unless `info` says what the popup has.
export const SquaresCard = ({
  challenge: { id, squares, filled },
  isPast,
  className,
  squareClass,
  nothing,
  info,
  children,
}: Readonly<{
  challenge: Challenge;
  isPast?: boolean;
  className: string;
  squareClass: (square: ChallengeSquare, index: number) => string;
  nothing?: (asks: string) => string;
  info?: SquarePopupContent;
  children: (square: ChallengeSquare, index: number) => ReactNode;
}>) => {
  // One popup for all the squares.
  const [popup] = useState(() => PopoverPrimitive.createHandle<unknown>());
  const list = useRef<HTMLOListElement>(null);
  const isFull = filled === squares.length;
  const phase = useCelebration(isFull, list);

  return (
    <>
      {isFull && phase === "playing" && <Finale kind='fireworks' sooner={popsSooner(squares.length)} />}
      <ol
        ref={list}
        data-celebration={phase}
        className={cn(
          "group/card mx-auto grid h-[calc(26.25rem+var(--page-extra))] max-w-md @4xl:h-[calc(28rem+var(--page-extra))]",
          className,
          isFull && "data-[celebration=playing]:animate-mosaic-fade",
        )}
      >
        {squares.map((square, index) => (
          <li
            key={square.place}
            style={{ animationDelay: `${popDelay(index, squares.length)}ms` }}
            className='min-h-0 min-w-0 group-data-[celebration=playing]/card:animate-square-pop motion-safe:group-data-[celebration=waiting]/card:opacity-0'
          >
            <PopoverTrigger handle={popup} payload={square.place} className={cn("size-full cursor-pointer focus-ring", squareClass(square, index))}>
              {/* Text, not a label, which would have to match what is drawn. */}
              <span className='sr-only'>{squareLabel(square)}</span>
              <span aria-hidden className='contents'>
                {children(square, index)}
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
              {square &&
                (info?.(square, () => popup.close()) ?? (
                  <SquareInfo challengeId={id} square={square} isPast={isPast} isCover={false} nothing={nothing?.(square.asks) ?? ""} />
                ))}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
