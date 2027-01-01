import { PopoverTitle } from "@/components/ui/popover";
import type { ChallengeSquare } from "@/types/challenges.type";
import { AddFinishedBook, ChangeBook } from "../ChangeBook";
import { SquareInfo } from "@/components/common/SquareInfo";

// What a prompt's popup has: the book the reader chose, to change or take out, or theirs
// to choose from. Nothing is suggested, since free text can't be checked.
export const PromptInfo = ({ challengeId, square, isPast, onDone }: Readonly<{ challengeId: string; square: ChallengeSquare; isPast?: boolean; onDone: () => void }>) => {
  const { place, asks, read } = square;
  if (read) {
    return (
      <>
        <SquareInfo challengeId={challengeId} square={square} isPast={isPast} isCover={false} nothing='' />
        {!isPast && <ChangeBook key={place} challengeId={challengeId} place={place} isFree onDone={onDone} />}
      </>
    );
  }
  return (
    <>
      <PopoverTitle className='wrap-anywhere'>
        No book for “{asks}”{!isPast && " yet"}
      </PopoverTitle>
      {!isPast && <AddFinishedBook key={place} challengeId={challengeId} place={place} isFree onDone={onDone} />}
    </>
  );
};
