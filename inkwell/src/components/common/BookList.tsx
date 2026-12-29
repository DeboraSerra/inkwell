import { BookCover } from "@/components/common/BookCover";
import { PopoverContent, PopoverTitle } from "@/components/ui/popover";
import type { ListedBook } from "@/types/stats.type";
import { Check } from "lucide-react";
import Link from "next/link";

const FinishedMark = () => (
  <span className='flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-1 ring-background'>
    <Check size={10} strokeWidth={3} aria-hidden />
  </span>
);

// What a calendar day, a month's bar or a count opens: its books, each linking to its page.
export const BookList = ({
  title,
  books,
}: Readonly<{ title: string; books: ListedBook[] }>) => (
  <PopoverContent className='max-h-80 w-64 gap-2 overflow-y-auto'>
    <PopoverTitle>{title}</PopoverTitle>
    <ul className='flex flex-col gap-1'>
      {books.map((book) => (
        <li key={book.readId ?? book.id}>
          <Link
            href={`/books/${book.id}`}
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
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </PopoverContent>
);
