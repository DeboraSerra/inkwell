"use client";

import { BookCover } from "@/components/common/BookCover";
import { FORMAT_LABELS } from "@/components/common/formats";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { shownPercent } from "@/server/journal/progress.rules";
import { shelfPath } from "@/server/library/shelf-filters";
import type { ReadingNowBook } from "@/types/stats.type";
import { cn } from "cn";
import { BookOpenText, LibraryBig } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

// A book in the carousel: its whole cover with how far into it the reader is,
// and its formats under it. Clicking it picks it and opens its menu. The title
// is on the cover, so it's written out only for a book without one.
export const PickBook = ({
  book,
  picked,
  onPick,
}: Readonly<{ book: ReadingNowBook; picked: boolean; onPick: () => void }>) => {
  const [open, setOpen] = useState(false);
  return (
    <div className='flex flex-col gap-1.5'>
      <DropdownMenu
        open={open}
        // Opened by the click below instead: the menu's own opening is on
        // pressing down, which would also open it when dragging the carousel.
        onOpenChange={(next) => !next && setOpen(false)}
      >
        <DropdownMenuTrigger
          aria-current={picked}
          tabIndex={picked ? undefined : -1}
          onClick={() => {
            onPick();
            setOpen(true);
          }}
          className={cn(
            "cursor-pointer rounded-md border-2 p-0.5 text-left focus-ring focus-visible:ring-inset",
            picked ? "border-primary" : "border-transparent",
          )}
        >
          <span className='relative block'>
            <BookCover
              src={book.coverUrl}
              className='aspect-2/3 h-auto w-full'
              width={112}
              height={168}
            />
            {book.progress !== null && (
              <span className='absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-2 py-0.5 text-xs font-semibold text-white'>
                {shownPercent(book.progress)}%
                <span className='sr-only'> read, </span>
              </span>
            )}
          </span>
          <span
            className={
              book.coverUrl
                ? "sr-only"
                : "mt-1 line-clamp-2 text-xs font-medium"
            }
          >
            {book.title}
          </span>
          {book.authors.length > 0 && (
            <span className='sr-only'> by {book.authors.join(", ")}</span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-fit'>
          <DropdownMenuItem render={<Link href={shelfPath("reading")} />}>
            <LibraryBig size={16} /> Open reading list
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`/books/${book.id}`} />}>
            <BookOpenText size={16} /> Open book details
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {book.formats.length > 0 && (
        <ul
          aria-label={`Formats of ${book.title}`}
          className='flex justify-center gap-2 text-muted-foreground'
        >
          {book.formats.map((format) => (
            <li key={format} title={FORMAT_LABELS[format].title}>
              {FORMAT_LABELS[format].label}
              <span className='sr-only'>{FORMAT_LABELS[format].title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
