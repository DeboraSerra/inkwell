import { BookCover } from "@/components/common/BookCover";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCelebration } from "@/hooks/use-celebration";
import { squareLabel } from "@/lib/challenge-squares";
import { popDelay, popsSooner } from "@/lib/goal-celebration";
import type { Challenge, ChallengeSquare } from "@/types/challenges.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import { useRef, useState } from "react";
import { Finale } from "../../Finale";
import { SquareInfo } from "../SquareInfo";

// The bands of the filled tags, in turn.
const BANDS = ["bg-(--card-rule)", "bg-(--stamp-3)", "bg-(--stamp-1)"];

// More letters than two lines hold beside a cover on the smallest page.
const LONG_NAME = 20;

const NameTag = ({ asks, read, band }: Readonly<Pick<ChallengeSquare, "asks" | "read"> & { band: string }>) => (
  <>
    <span className={cn("shrink-0 py-0.5 text-center text-base leading-tight", read ? cn(band, "text-white") : "bg-muted text-muted-foreground")}>
      Hello, my name is
    </span>
    <span className='flex min-h-0 flex-1 items-center gap-1.5 px-1.5 py-1'>
      {read && (
        <span className='aspect-2/3 h-full max-h-16 shrink-0 overflow-hidden'>
          <BookCover src={read.coverUrl} title={read.title} className='size-full rounded-none' width={64} height={96} />
        </span>
      )}
      <span className={cn("min-w-0 flex-1 text-center", asks.length > LONG_NAME ? "text-base leading-none" : "text-xl leading-[1.05]", read ? "font-bold" : "text-muted-foreground")}>
        <span className={cn("wrap-anywhere", asks.length > LONG_NAME ? "line-clamp-3" : "line-clamp-2")}>{asks}</span>
      </span>
    </span>
  </>
);

// A card's authors as name tags (F21), chosen by the user. Clicking one says its book, or
// suggests some. With all of them filled, they pop up one by one and end in fireworks, each
// time the page opens.
export const AuthorsCard = ({ challenge: { id, squares, filled }, isPast }: Readonly<{ challenge: Challenge; isPast?: boolean }>) => {
  // One popup for all the tags.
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
          "group/card mx-auto grid h-[calc(26.25rem+var(--page-extra))] max-w-md grid-cols-2 grid-rows-5 gap-2 @4xl:h-[calc(28rem+var(--page-extra))]",
          isFull && "data-[celebration=playing]:animate-mosaic-fade",
        )}
      >
        {squares.map((square, index) => (
          <li
            key={square.place}
            style={{ animationDelay: `${popDelay(index, squares.length)}ms` }}
            className='min-h-0 min-w-0 group-data-[celebration=playing]/card:animate-square-pop motion-safe:group-data-[celebration=waiting]/card:opacity-0'
          >
            <PopoverTrigger
              handle={popup}
              payload={square.place}
              className={cn(
                "flex size-full cursor-pointer flex-col overflow-hidden rounded-lg border bg-white transition-shadow shadow-foreground/50 hover:shadow-[0_1px_8px_1px] focus-ring data-popup-open:shadow-[0_1px_8px_1px] motion-reduce:transition-none",
                square.read ? "border-foreground" : "border-dashed border-muted-foreground",
              )}
            >
              {/* Text, not a label, which would have to match what is drawn. */}
              <span className='sr-only'>{squareLabel(square)}</span>
              <span aria-hidden className='contents'>
                <NameTag asks={square.asks} read={square.read} band={BANDS[index % BANDS.length]} />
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
              {square && <SquareInfo challengeId={id} square={square} isPast={isPast} isCover={false} nothing={`Nothing in your TBR is by ${square.asks}.`} />}
            </PopoverContent>
          );
        }}
      </Popover>
    </>
  );
};
