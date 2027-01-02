"use client";

import { useIsCut } from "@/hooks/use-is-cut";
import type { Review } from "@/types/reviews.type";
import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { ThoughtsSheet } from "./ThoughtsSheet";
import { WrittenText } from "./WrittenText";

// What the reader wrote of a book (11.2c), as much of it as fits, on a box that opens the
// sheet it's all on.
export const Thoughts = ({ review }: Readonly<{ review: Review }>) => {
  const [isOpen, setIsOpen] = useState(false);
  const start = useRef<HTMLDivElement>(null);
  const isCut = useIsCut(start);
  const { text } = review;
  return (
    <>
      <div className='absolute inset-x-3 top-3 bottom-2 @4xl:inset-x-4 @4xl:top-4'>
        {/* As a column with the next one out of sight, so no line is cut in half. */}
        <div ref={start} className='h-full columns-1 gap-8 orphans-1 widows-1 overflow-hidden [column-fill:auto] @4xl:text-[1.375rem]'>
          {text && <WrittenText text={text} />}
        </div>
      </div>
      <button
        type='button'
        data-not-in-image
        onClick={() => setIsOpen(true)}
        className='absolute inset-0 flex cursor-pointer items-end justify-end rounded-2xl hover:bg-foreground/3 focus-ring'
      >
        {text ? (
          <>
            {isCut && (
              <span className='mr-3 -mb-3 rounded-lg border border-foreground bg-background px-3 text-base leading-5.5 @4xl:text-lg @4xl:leading-5.5'>
                Read all
              </span>
            )}
            <span className='sr-only'>{isCut ? " of your thoughts, or change them" : "Change your thoughts"}</span>
          </>
        ) : (
          <span className='m-auto flex items-center gap-2 text-(--pencil)'>
            <Pencil aria-hidden className='size-4' />
            Write your thoughts
          </span>
        )}
      </button>
      {isOpen && <ThoughtsSheet review={review} onClose={() => setIsOpen(false)} />}
    </>
  );
};
