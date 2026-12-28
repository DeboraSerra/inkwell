import { BookCover } from "@/components/common/BookCover";
import { PopoverTitle } from "@/components/ui/popover";
import type { ChallengeSquare } from "@/types/challenges.type";
import Link from "next/link";
import { Suggestions } from "./Suggestions";

// What a square's popup says: its book, or for an empty one a few from the TBR.
// `isCover` is whether the page already shows the whole cover, which is here otherwise.
// `nothing` is said when no book of the TBR fits.
export const SquareInfo = ({
  challengeId,
  square: { place, asks, read },
  isCover,
  nothing,
}: Readonly<{
  challengeId: string;
  square: ChallengeSquare;
  isCover: boolean;
  nothing: string;
}>) => (
  <>
    <PopoverTitle className='wrap-anywhere'>
      {read ? (
        <Link
          href={`/books/${read.bookId}`}
          className='rounded-sm underline-offset-4 hover:underline focus-ring flex items-center gap-2'
        >
          {!isCover && (
            <BookCover
              src={read.coverUrl}
              className='h-18 w-12'
              width={48}
              height={72}
            />
          )}
          <span className='min-w-0'>{read.title}</span>
        </Link>
      ) : (
        `No book for ${asks} yet`
      )}
    </PopoverTitle>
    {!read && (
      <Suggestions
        key={place}
        challengeId={challengeId}
        place={place}
        nothing={nothing}
      />
    )}
  </>
);
