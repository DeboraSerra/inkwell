import { BookCover } from "@/components/common/BookCover";
import { nothingFits } from "@/lib/challenge-squares";
import type { Challenge, ChallengeSquare, SquarePopupContent } from "@/types/challenges.type";
import { cn } from "cn";
import { SquaresCard } from "../SquaresCard";

// The bands of the filled tags, in turn.
const BANDS = ["bg-(--card-rule)", "bg-(--stamp-3)", "bg-(--stamp-1)"];

// More letters than two lines hold beside a cover on the smallest page.
const LONG_NAME = 20;

const NameTag = ({
  asks,
  read,
  band,
  greeting,
}: Readonly<Pick<ChallengeSquare, "asks" | "read"> & { band: string; greeting: string }>) => (
  <>
    <span
      className={cn(
        "shrink-0 py-0.5 text-center text-base leading-tight",
        read ? cn(band, "text-white") : "bg-muted text-muted-foreground",
      )}
    >
      {greeting}
    </span>
    <span className='flex min-h-0 flex-1 items-center gap-1.5 px-1.5 py-1'>
      {read && (
        <span className='aspect-2/3 h-full max-h-16 shrink-0 overflow-hidden'>
          <BookCover
            src={read.coverUrl}
            title={read.title}
            className='size-full rounded-none'
            width={64}
            height={96}
          />
        </span>
      )}
      <span
        className={cn(
          "min-w-0 flex-1 text-center",
          asks.length > LONG_NAME
            ? "text-base leading-none"
            : "text-xl leading-[1.05]",
          read ? "font-bold" : "text-muted-foreground",
        )}
      >
        <span
          className={cn(
            "wrap-anywhere",
            asks.length > LONG_NAME ? "line-clamp-3" : "line-clamp-2",
          )}
        >
          {asks}
        </span>
      </span>
    </span>
  </>
);

// A card's authors as name tags (F21), chosen by the user. Also a custom challenge's
// prompts (F26), with a `greeting` and an `info` of their own.
export const AuthorsCard = ({
  challenge,
  isPast,
  greeting = "Hello, my name is",
  info,
}: Readonly<{ challenge: Challenge; isPast?: boolean; greeting?: string; info?: SquarePopupContent }>) => (
  <SquaresCard
    challenge={challenge}
    isPast={isPast}
    className='grid-cols-2 grid-rows-5 gap-2'
    squareClass={({ read }) =>
      cn(
        "flex flex-col overflow-hidden rounded-lg border bg-white transition-shadow shadow-foreground/50 hover:shadow-[0_1px_8px_1px] data-popup-open:shadow-[0_1px_8px_1px] motion-reduce:transition-none",
        read ? "border-foreground" : "border-dashed border-muted-foreground",
      )
    }
    info={info}
    nothing={(asks) => nothingFits("AUTHORS", asks)}
  >
    {({ asks, read }, index) => (
      <NameTag asks={asks} read={read} greeting={greeting} band={BANDS[index % BANDS.length]} />
    )}
  </SquaresCard>
);
