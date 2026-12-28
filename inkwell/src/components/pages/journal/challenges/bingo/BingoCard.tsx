import type { BingoShape } from "@/generated/prisma/enums";
import { BINGO_SHAPES } from "@/lib/bingo-shapes";
import { FREE_PLACE } from "@/server/challenges/bingo.rules";
import type { ChallengeSquare } from "@/types/challenges.type";
import { cn } from "cn";

const PLACES = Array.from({ length: 25 }, (_, index) => index + 1);

// Stamped by hand: never quite straight, nor in the middle.
const STAMPS = [
  { rotate: "-6deg", translate: "-1px 1px" },
  { rotate: "4deg", translate: "1px -1px" },
  { rotate: "-3deg", translate: "0 1px" },
  { rotate: "7deg", translate: "-1px -1px" },
  { rotate: "-5deg", translate: "1px 0" },
];

const Stamp = ({ shape, place }: Readonly<{ shape: BingoShape; place: number }>) => {
  const { path, corner } = BINGO_SHAPES[shape];
  return (
    <svg
      aria-hidden
      viewBox='0 0 24 24'
      style={STAMPS[place % STAMPS.length]}
      strokeWidth={corner}
      strokeLinejoin='round'
      className='absolute size-[min(94cqw,94cqh,4.75rem)] overflow-visible fill-current stroke-current text-[color-mix(in_oklab,var(--color-anzac-300)_75%,white)]'
    >
      <path d={path} />
    </svg>
  );
};

// A printed bingo card laid on the page (11g4), chosen by the user: a square with a
// book gets the card's shape in gold ink, and the middle one is free. It's light on the app's dark
// dialogs too, where a new one is shown before starting.
export const BingoCard = ({ squares, shape, className }: Readonly<{ squares: readonly ChallengeSquare[]; shape: BingoShape; className?: string }>) => (
  <div
    className={cn(
      "notebook mx-auto flex w-full max-w-md -rotate-[0.6deg] flex-col overflow-hidden rounded-lg bg-card font-hand text-base text-card-foreground shadow-[0_2px_6px] shadow-foreground/30",
      className,
    )}
  >
    <div aria-hidden className='grid shrink-0 grid-cols-5 bg-big-stone-800 text-center text-3xl leading-9 font-bold text-merino-100'>
      {[..."BINGO"].map((letter) => (
        <span key={letter}>{letter}</span>
      ))}
    </div>
    <ol className='grid min-h-0 flex-1 grid-cols-5 grid-rows-5 gap-px bg-border'>
      {PLACES.map((place) => {
        const square = squares.find((one) => one.place === place);
        const isFree = place === FREE_PLACE;
        return (
          <li key={place} className='relative flex min-w-0 [container-type:size] items-center justify-center overflow-hidden bg-card px-0.5 text-center leading-[0.95] @4xl:text-lg @4xl:leading-none'>
            {(isFree || square?.read) && <Stamp shape={shape} place={place} />}
            {isFree ? (
              <span className='relative font-bold'>Free</span>
            ) : (
              <span className='relative wrap-break-word'>
                {/* The one word too long for a small phone's square. */}
                {square?.asks.replaceAll("audiobook", "audio\u00adbook")}
                {square?.read && <span className='sr-only'>: {square.read.title}</span>}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  </div>
);
