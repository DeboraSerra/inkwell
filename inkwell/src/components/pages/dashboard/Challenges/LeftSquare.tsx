import { SquareInfo } from "@/components/common/SquareInfo";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToday } from "@/hooks/useToday";
import { nothingFits } from "@/lib/challenge-squares";
import type { OpenChallenge, StoredSquare } from "@/types/challenges.type";
import { cn } from "cn";

const BUBBLE =
  "h-6 truncate rounded-xl border border-dashed border-muted-foreground/60 px-2.5 py-0.5";

// What an empty square asks for. Pointing at it or pressing it suggests the same books of
// the TBR as in the journal. A past year's can't be filled anymore, and a custom challenge
// has no suggestions there either.
export const LeftSquare = ({
  year,
  challenge: { id, kind, genre },
  square,
}: Readonly<{
  year: number;
  challenge: OpenChallenge;
  square: StoredSquare;
}>) => {
  const { asks } = square;
  const isPast = year < Number(useToday().slice(0, 4));
  if (isPast || kind === "CUSTOM") {
    return (
      <span title={asks} className={BUBBLE}>
        {asks}
      </span>
    );
  }
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={200}
        className={cn(
          BUBBLE,
          "cursor-pointer hover:border-foreground hover:bg-muted focus-ring focus-visible:ring-inset data-popup-open:border-foreground data-popup-open:bg-muted",
        )}
      >
        {asks}
      </PopoverTrigger>
      <PopoverContent className='max-h-(--available-height) w-64 overflow-y-auto'>
        <SquareInfo
          challengeId={id}
          square={{
            ...square,
            asks: kind === "BINGO" ? `“${asks}”` : asks,
            read: null,
          }}
          isCover={false}
          nothing={nothingFits(kind, asks, genre)}
        />
      </PopoverContent>
    </Popover>
  );
};
