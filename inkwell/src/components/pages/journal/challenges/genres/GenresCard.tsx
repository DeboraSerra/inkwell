import { formatPartialDate } from "@/server/library/read-label.rules";
import { nothingFits } from "@/lib/challenge-squares";
import type { Challenge, SquarePopupContent } from "@/types/challenges.type";
import { cn } from "cn";
import { SquaresCard } from "../SquaresCard";

// How each stamp landed, its shape and its ink.
const TILTS = [-9, 6, -4, 10, -7, 3, 8];
const SHAPES = ["rounded-lg", "rounded-full"];
const INKS = ["border-(--card-rule) text-(--card-rule)", "border-(--stamp-3) text-(--stamp-3)", "border-(--stamp-1) text-(--stamp-1)"];
// Each ink four times, and never beside or above itself in the rows of three.
const INK_ORDER = [0, 1, 0, 2, 0, 1, 1, 2, 0, 2, 1, 2];

// More letters than a round stamp holds on the smallest page.
const LONG_NAME = 9;
// And more than any genre has: a custom challenge's prompt.
const LONG_PROMPT = 18;

const sizeOf = ({ length }: string) => {
  if (length > LONG_PROMPT) return "px-1.5 text-sm leading-none";
  return length > LONG_NAME ? "px-1.5 text-base leading-none" : "text-lg leading-none";
};

// A card's genres as passport stamps (F22), chosen by the user: each is stamped with the day
// its book was finished. Also a custom challenge's prompts (F26), with an `info` of their own.
export const GenresCard = ({ challenge, isPast, info }: Readonly<{ challenge: Challenge; isPast?: boolean; info?: SquarePopupContent }>) => (
  <SquaresCard
    challenge={challenge}
    isPast={isPast}
    className='grid-cols-3 grid-rows-4 gap-1.5'
    squareClass={() => "group/stamp flex items-center justify-center rounded-lg"}
    info={info}
    nothing={(asks) => nothingFits("GENRES", asks)}
  >
    {({ asks, read }, index) => (
      <span
        style={read ? { rotate: `${TILTS[index % TILTS.length]}deg` } : undefined}
        className={cn(
          "flex aspect-square w-full max-w-25 flex-col items-center justify-center gap-0.5 text-center leading-none transition-shadow shadow-foreground/40 group-hover/stamp:shadow-[0_1px_8px_1px] group-data-popup-open/stamp:shadow-[0_1px_8px_1px] motion-reduce:transition-none",
          sizeOf(asks),
          SHAPES[index % SHAPES.length],
          read ? cn("border-4 border-double font-bold", INKS[INK_ORDER[index % INK_ORDER.length]]) : "border border-dashed border-muted-foreground text-muted-foreground",
        )}
      >
        <span className='wrap-anywhere'>{asks}</span>
        {read?.ended && <span className='text-sm leading-none'>{formatPartialDate(read.ended)}</span>}
      </span>
    )}
  </SquaresCard>
);
