import { BookLink } from "@/components/common/BookLink";
import { BookCover } from "@/components/common/BookCover";
import type { ListedBook } from "@/types/stats.type";
import { Check } from "lucide-react";

const FinishedMark = () => (
  <span className='flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-1 ring-background'>
    <Check size={10} strokeWidth={3} aria-hidden />
  </span>
);

// Books in a popup, each with its small cover and linking to its page, or to its
// review (BookLink).
export const BookLinks = ({
  label,
  books,
}: Readonly<{ label?: string; books: ListedBook[] }>) => (
  <ul aria-label={label} className='flex flex-col gap-1'>
    {books.map((book) => (
      <li key={book.readId ?? book.id}>
        <BookLink
          id={book.id}
          readId={book.readId}
          className='flex items-center gap-2 rounded-md p-1 hover:bg-muted focus-ring focus-visible:ring-inset'
        >
          <BookCover
            src={book.coverUrl}
            lazy
            className='h-12 w-8'
            width={32}
            height={48}
          />
          <span className='flex min-w-0 flex-col gap-0.5'>
            <span className='line-clamp-2 font-medium wrap-anywhere'>
              {book.title}
            </span>
            {book.finished && (
              <span className='flex items-center gap-1 text-xs text-muted-foreground'>
                <FinishedMark /> Finished
              </span>
            )}
            {book.times !== undefined && book.times > 1 && (
              <span className='text-xs text-muted-foreground'>
                {book.times} times
              </span>
            )}
          </span>
        </BookLink>
      </li>
    ))}
  </ul>
);
