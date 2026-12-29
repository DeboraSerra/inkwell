import { BookCover } from "@/components/common/BookCover";
import { PopoverTitle } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { MONTHS } from "@/lib/month-names";
import { chooseBook } from "@/server/matrix/matrix.controller";
import type { ChooseBookResult, MatrixBook } from "@/types/matrix.type";
import { cn } from "cn";
import { Check } from "lucide-react";
import { useTransition } from "react";

// What a square's popup asks (11h4): which of its two books was liked more. Clicking one
// chooses it, or changes the choice.
export const PairChoice = ({ year, books, winner, onDone }: Readonly<{ year: number; books: MatrixBook[]; winner?: number; onDone: () => void }>) => {
  const [isChoosing, startChoosing] = useTransition();
  const choose = (month: number) => {
    if (isChoosing) return;
    if (month === winner) return onDone();
    const liked = books.find((one) => one.month === month);
    const other = books.find((one) => one.month !== month);
    if (!liked || !other) return;
    startChoosing(async () => {
      const { error }: ChooseBookResult = await chooseBook(year, liked.book.readId, other.book.readId).catch(() => ({ error: "The book couldn't be chosen. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      else onDone();
    });
  };
  return (
    <>
      <PopoverTitle>Which did you like more?</PopoverTitle>
      <div className='grid grid-cols-2 gap-2'>
        {books.map(({ month, book }) => (
          <button
            key={month}
            type='button'
            aria-pressed={month === winner}
            aria-disabled={isChoosing}
            onClick={() => choose(month)}
            className={cn("relative flex cursor-pointer flex-col items-center gap-1 rounded-md border p-2 wrap-anywhere hover:bg-muted focus-ring", month === winner && "border-anzac-500 bg-muted")}
          >
            <BookCover src={book.coverUrl} className='h-27 w-18' width={72} height={108} />
            <span className='line-clamp-3 leading-tight font-medium'>{book.title}</span>
            <span className='text-xs text-muted-foreground'>{MONTHS[month - 1]}</span>
            {month === winner && <Check aria-hidden className='absolute top-1 right-1 size-5 rounded-full bg-anzac-500 p-0.5 text-merino-950' />}
          </button>
        ))}
      </div>
    </>
  );
};
