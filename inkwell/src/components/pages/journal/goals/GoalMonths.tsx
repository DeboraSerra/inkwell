import { MONTHS } from "@/lib/month-names";
import { cn } from "cn";
import { Star } from "lucide-react";

// A box for each month, colored in up to how much of it went well: starred when `isStarred`
// says so. Those to come are left empty.
export const GoalMonths = ({
  title,
  counts,
  fullAt,
  isStarred,
  describe,
  firstToCome,
}: Readonly<{
  title: string;
  counts: readonly number[];
  // The count that fills a month's box, from 0 for January.
  fullAt: (month: number) => number;
  isStarred: (count: number, month: number) => boolean;
  describe: (count: number) => string;
  firstToCome: number;
}>) => (
  <ol aria-label={title} className='flex min-h-0 grow gap-0.5 @sm:gap-1'>
    {MONTHS.map((name, month) => {
      const isToCome = month >= firstToCome;
      const count = counts[month];
      const filled = Math.min(count / fullAt(month), 1) * 100;
      const hasStar = !isToCome && isStarred(count, month);
      return (
        <li key={name} className='flex min-w-0 flex-1 flex-col text-center'>
          <span aria-hidden className='text-sm leading-4 text-muted-foreground @4xl:text-base @4xl:leading-5'>
            {name[0]}
          </span>
          <span className='sr-only'>
            {name}: {isToCome ? "not yet" : describe(count)}
          </span>
          <span
            aria-hidden
            className={cn(
              "relative flex min-h-0 grow flex-col items-center justify-end overflow-hidden rounded-[10px_3px_8px_3px/3px_8px_3px_10px] border border-foreground bg-background",
              isToCome && "border-dashed border-muted-foreground",
            )}
          >
            {!isToCome && (
              <>
                <span
                  style={{ height: `${filled}%` }}
                  className={cn("absolute inset-x-0 bottom-0", hasStar ? "bg-anzac-300" : "bg-anzac-200")}
                />
                {hasStar && <Star className='relative mt-1 mb-auto size-3 shrink-0 fill-foreground @4xl:size-3.5' />}
                <span className={cn("relative text-base leading-5 @4xl:text-lg @4xl:leading-6", count === 0 && "text-muted-foreground")}>
                  {count}
                </span>
              </>
            )}
          </span>
        </li>
      );
    })}
  </ol>
);
