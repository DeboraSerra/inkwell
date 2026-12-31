import { BookCover } from "@/components/common/BookCover";
import type { Challenge, SquarePopupContent } from "@/types/challenges.type";
import { cn } from "cn";
import { Check } from "lucide-react";
import { SquaresCard } from "../SquaresCard";

// More letters than one line holds on the smallest page.
const LONG_PROMPT = 28;

// A challenge's prompts as a checklist (F26), chosen by the user. There's always room for
// as many as one can have, so a short one leaves the rest of the page blank.
export const Checklist = ({ challenge, isPast, info }: Readonly<{ challenge: Challenge; isPast?: boolean; info: SquarePopupContent }>) => (
  <SquaresCard
    challenge={challenge}
    isPast={isPast}
    className='grid-cols-1 grid-rows-12'
    squareClass={() => "flex items-center gap-2 border-b border-(--card-rule)/40 px-1 text-left hover:bg-anzac-300/20 focus-visible:ring-inset data-popup-open:bg-anzac-300/20"}
    info={info}
  >
    {({ asks, read }) => (
      <>
        <span className='flex size-4.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-foreground'>
          {read && <Check strokeWidth={4} className='size-6 shrink-0 -translate-y-0.5 text-(--stamp-1)' />}
        </span>
        <span className={cn("min-w-0 flex-1 wrap-anywhere", asks.length > LONG_PROMPT ? "line-clamp-2 text-base leading-none" : "text-xl leading-none", !read && "text-muted-foreground")}>{asks}</span>
        {read && (
          <span className='aspect-2/3 h-[calc(100%-0.375rem)] shrink-0 overflow-hidden'>
            <BookCover src={read.coverUrl} title={read.title} className='size-full rounded-none' width={24} height={36} />
          </span>
        )}
      </>
    )}
  </SquaresCard>
);
