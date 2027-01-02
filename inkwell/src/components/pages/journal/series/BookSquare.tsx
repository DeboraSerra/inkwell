"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useReviewPath } from "@/hooks/use-review-path";
import type { SeriesBook } from "@/types/series.type";
import { cn } from "cn";
import Link from "next/link";
import { useRef, useState } from "react";

const PAINTS = { now: "bg-anzac-400", before: "bg-anzac-200" };

// A chosen book's square. On hover or a tap it says which book it is and whether
// it's read, which its color alone wouldn't.
export const BookSquare = ({
  book,
  onChoose,
}: Readonly<{ book: SeriesBook; onChoose?: (button: HTMLElement) => void }>) => {
  const { id, readId, title, square, paint, note } = book;
  const review = useReviewPath(readId);
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        ref={button}
        openOnHover
        delay={200}
        aria-label={`Book ${square}: ${title}. ${note}`}
        className={cn(
          "absolute inset-0 cursor-pointer focus-ring focus-visible:ring-inset",
          paint ? PAINTS[paint] : "hover:bg-anzac-300/25",
        )}
      />
      <PopoverContent className='w-64'>
        <PopoverTitle className='wrap-anywhere'>{title}</PopoverTitle>
        <PopoverDescription>
          Book {square} · {note}
        </PopoverDescription>
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' variant='secondary' nativeButton={false} render={review ? <Link href={review} prefetch={false} scroll={false} /> : <Link href={`/books/${id}`} />}>
            {review ? "Open review" : "Open book"}
          </Button>
          {onChoose && (
            <Button
              type='button'
              size='sm'
              variant='ghost'
              onClick={() => {
                setIsOpen(false);
                if (button.current) onChoose(button.current);
              }}
            >
              Change books
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
