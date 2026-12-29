import { BookCover } from "@/components/common/BookCover";
import { MONTHS } from "@/lib/month-names";
import type { MatrixBook } from "@/types/matrix.type";
import { cn } from "cn";
import { Check } from "lucide-react";

// One of a pair's two books, to choose it.
export const BookOption = ({ book: { month, book }, isChosen, onChoose }: Readonly<{ book: MatrixBook; isChosen: boolean; onChoose: () => void }>) => (
  <button
    type='button'
    aria-pressed={isChosen}
    onClick={onChoose}
    className={cn("relative flex cursor-pointer flex-col items-center gap-1 rounded-md border p-2 wrap-anywhere hover:bg-muted focus-ring", isChosen && "border-anzac-500 bg-muted")}
  >
    <BookCover src={book.coverUrl} className='aspect-2/3 h-auto w-full max-w-36' width={144} height={216} />
    {/* As tall for a short title, so the covers stay put from one pair to the next. */}
    <span className='line-clamp-3 min-h-[3lh] leading-tight font-medium'>{book.title}</span>
    <span className='text-xs text-muted-foreground'>{MONTHS[month - 1]}</span>
    {isChosen && <Check aria-hidden className='absolute top-1 right-1 size-5 rounded-full bg-anzac-500 p-0.5 text-merino-950' />}
  </button>
);
