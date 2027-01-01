import { PopoverTrigger } from "@/components/ui/popover";
import type { BingoShape } from "@/generated/prisma/enums";
import { BINGO_SHAPES } from "@/lib/bingo-shapes";
import { squareLabel } from "@/lib/challenge-squares";
import { popDelay } from "@/lib/goal-celebration";
import { FREE_PLACE } from "@/server/challenges/bingo.rules";
import type { ChallengeSquare } from "@/types/challenges.type";
import type { CelebrationPhase } from "@/types/journal.type";
import type { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import type { ReactNode, Ref } from "react";

const PLACES = Array.from({ length: 25 }, (_, index) => index + 1);

// Stamped by hand: never quite straight, nor in the middle.
const STAMPS = [
  { rotate: "-6deg", translate: "-1px 1px" },
  { rotate: "4deg", translate: "1px -1px" },
  { rotate: "-3deg", translate: "0 1px" },
  { rotate: "7deg", translate: "-1px -1px" },
  { rotate: "-5deg", translate: "1px 0" },
];

// One wider than a small phone's square, as in a prompt the reader wrote, is split.
const LONG_WORD = /\S{10}/;

const Stamp = ({
  shape,
  place,
  isFull,
}: Readonly<{ shape: BingoShape; place: number; isFull: boolean }>) => {
  const { path, corner } = BINGO_SHAPES[shape];
  return (
    <svg
      aria-hidden
      viewBox='0 0 24 24'
      style={{
        ...STAMPS[place % STAMPS.length],
        animationDelay: `${popDelay(place - 1, PLACES.length)}ms`,
      }}
      strokeWidth={corner}
      strokeLinejoin='round'
      className={cn(
        "absolute size-[min(94cqw,94cqh,4.75rem)] overflow-visible fill-current stroke-current text-[color-mix(in_oklab,var(--color-anzac-300)_75%,white)]",
        isFull &&
          "group-data-[celebration=playing]/card:animate-square-pop motion-safe:group-data-[celebration=waiting]/card:opacity-0",
      )}
    >
      <path d={path} />
    </svg>
  );
};

// A printed bingo card laid on the page (11g4), chosen by the user: a square with a
// book gets the card's shape in gold ink, and the middle one is free. It's light on the app's dark
// dialogs too, where a new one is shown before starting. Once started, `popup` opens from
// its squares, `children` are the lines over them, and a full one is stamped again.
export const BingoCard = ({
  squares,
  shape,
  className,
  ref,
  popup,
  phase = "done",
  isFull = false,
  children,
}: Readonly<{
  squares: readonly ChallengeSquare[];
  shape: BingoShape;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  popup?: PopoverPrimitive.Handle<unknown>;
  phase?: CelebrationPhase;
  isFull?: boolean;
  children?: ReactNode;
}>) => (
  <div
    className={cn(
      "notebook mx-auto flex w-full max-w-md -rotate-[0.6deg] flex-col overflow-hidden rounded-lg bg-card font-hand text-base text-card-foreground shadow-[0_2px_6px] shadow-foreground/30",
      className,
    )}
  >
    <div
      aria-hidden
      className='grid shrink-0 grid-cols-5 bg-big-stone-800 text-center text-3xl leading-9 font-bold text-merino-100'
    >
      {[..."BINGO"].map((letter) => (
        <span key={letter}>{letter}</span>
      ))}
    </div>
    <div
      ref={ref}
      data-celebration={phase}
      className={cn(
        "group/card relative isolate min-h-0 flex-1",
        isFull && "data-[celebration=playing]:animate-mosaic-fade",
      )}
    >
      <ol className='grid size-full grid-cols-5 grid-rows-5 gap-px bg-border'>
        {PLACES.map((place) => {
          const square = squares.find((one) => one.place === place);
          const isFree = place === FREE_PLACE;
          // The one word too long for a small phone's square.
          const asks = square?.asks.replaceAll("audiobook", "audio\u00adbook");
          return (
            <li
              key={place}
              className='relative flex min-w-0 [container-type:size] items-center justify-center overflow-hidden bg-card px-0.5 text-center leading-[0.95] @4xl:text-lg @4xl:leading-none'
            >
              {(isFree || square?.read) && (
                <Stamp shape={shape} place={place} isFull={isFull} />
              )}
              {isFree && <span className='relative font-bold'>Free</span>}
              {square && !popup && (
                <span className='relative wrap-break-word'>{asks}</span>
              )}
              {square && popup && (
                <PopoverTrigger
                  handle={popup}
                  payload={place}
                  className='absolute inset-0 flex cursor-pointer items-center justify-center px-0.5 leading-[inherit] hover:bg-anzac-300/20 focus-ring focus-visible:ring-inset data-popup-open:bg-anzac-300/20'
                >
                  <span className='sr-only'>{squareLabel(square)}</span>
                  <span aria-hidden className={cn("wrap-break-word", LONG_WORD.test(square.asks) && "max-w-full wrap-anywhere hyphens-auto")}>
                    {asks}
                  </span>
                </PopoverTrigger>
              )}
            </li>
          );
        })}
      </ol>
      {children}
    </div>
  </div>
);
