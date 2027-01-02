import { BookLink } from "@/components/common/BookLink";
import { BookCover } from "@/components/common/BookCover";
import { PopoverTitle } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChallengeSquare } from "@/types/challenges.type";
import type { ReactNode } from "react";
import { Suggestions } from "./Suggestions";

// What a square's popup says: its book, or for an empty one a few from the TBR.
// `isCover` is whether the page already shows the whole cover, which is here otherwise.
// `nothing` is said when no book of the TBR fits. `finished`, if any, is a second tab to
// put a finished book in an empty one (asked by the user, only on the bingo). In a past
// year (`isPast`) nothing can fill it anymore, so nothing is offered.
export const SquareInfo = ({
  challengeId,
  square: { place, asks, read },
  isCover,
  nothing,
  finished,
  isPast = false,
}: Readonly<{
  challengeId: string;
  square: ChallengeSquare;
  isCover: boolean;
  nothing: string;
  finished?: ReactNode;
  isPast?: boolean;
}>) => {
  const suggestions = <Suggestions key={place} challengeId={challengeId} place={place} nothing={nothing} />;
  return (
    <>
      <PopoverTitle className='wrap-anywhere'>
        {read ? (
          <BookLink
            id={read.bookId}
            readId={read.id}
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
          </BookLink>
        ) : (
          `No book for ${asks}${isPast ? "" : " yet"}`
        )}
      </PopoverTitle>
      {!read && !isPast && !finished && suggestions}
      {!read && !isPast && finished && (
        <Tabs key={place} defaultValue='tbr'>
          <TabsList className='w-full'>
            <TabsTrigger value='tbr' className='flex-1'>
              Suggestions
            </TabsTrigger>
            <TabsTrigger value='finished' className='flex-1'>
              Finished
            </TabsTrigger>
          </TabsList>
          <TabsContent value='tbr'>{suggestions}</TabsContent>
          <TabsContent value='finished' className='flex flex-col gap-2.5'>
            {finished}
          </TabsContent>
        </Tabs>
      )}
    </>
  );
};
