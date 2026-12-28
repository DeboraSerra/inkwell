import { BookCover } from "@/components/common/BookCover";
import { PopoverTitle } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { MONTHS } from "@/lib/month-names";
import { pickMonthBook } from "@/server/favorites/favorites.controller";
import type { MonthFavorite, PickMonthResult } from "@/types/favorites.type";
import { cn } from "cn";
import Link from "next/link";
import { useTransition } from "react";

const BOOK = "flex w-full items-center gap-2 rounded-sm p-1 text-left wrap-anywhere focus-ring focus-visible:ring-inset";

// What a month's popup says (11h2): its book, with a link to its page, and the others
// finished in it, any of which can take its place. Clicking one picks it.
export const MonthChoice = ({ year, favorite: { month, pick, books }, onDone }: Readonly<{ year: number; favorite: MonthFavorite; onDone: () => void }>) => {
  const [isPicking, startPicking] = useTransition();
  const choose = (readId: string) => {
    if (isPicking) return;
    startPicking(async () => {
      const { error }: PickMonthResult = await pickMonthBook(year, month, readId).catch(() => ({ error: "The book couldn't be picked. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      else onDone();
    });
  };
  const others = books.filter(({ id }) => id !== pick?.id);
  const name = MONTHS[month - 1];
  return (
    <>
      <PopoverTitle>{pick ? `Book of ${name}` : `Which was your book of ${name}?`}</PopoverTitle>
      {pick && (
        <Link href={`/books/${pick.id}`} className={cn(BOOK, "font-medium underline-offset-4 hover:underline")}>
          <BookCover src={pick.coverUrl} className='h-18 w-12' width={48} height={72} />
          <span className='min-w-0'>{pick.title}</span>
        </Link>
      )}
      {others.length > 0 && (
        <div className={cn("flex flex-col gap-1", pick && "border-t pt-2")}>
          {pick && <p className='text-xs text-muted-foreground'>Or pick another you finished</p>}
          <ul aria-label={`Finished in ${name}`} className='flex max-h-60 flex-col gap-0.5 overflow-y-auto'>
            {others.map(({ readId, title, coverUrl }) => (
              <li key={readId}>
                <button type='button' aria-disabled={isPicking} onClick={() => choose(readId)} className={cn(BOOK, "cursor-pointer hover:bg-muted")}>
                  <BookCover src={coverUrl} className='h-10.5 w-7' width={28} height={42} isTitleLarge />
                  <span className='line-clamp-2 min-w-0 leading-tight'>{title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};
