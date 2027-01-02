import { BookLink } from "@/components/common/BookLink";
import { BookCover } from "@/components/common/BookCover";
import { PopoverTitle } from "@/components/ui/popover";
import { MONTHS } from "@/lib/month-names";
import type { FinishedBook } from "@/types/stats.type";

// What a month's popup says on the matrix (11h4): its book's cover and whole title, with
// a link to its review.
export const MonthBook = ({ month, book }: Readonly<{ month: number; book: FinishedBook }>) => (
  <>
    <PopoverTitle>Book of {MONTHS[month - 1]}</PopoverTitle>
    <BookLink id={book.id} readId={book.readId} className='flex items-center gap-3 rounded-sm p-1 font-medium wrap-anywhere underline-offset-4 hover:underline focus-ring'>
      <BookCover src={book.coverUrl} className='h-27 w-18' width={72} height={108} />
      <span className='min-w-0'>{book.title}</span>
    </BookLink>
  </>
);
