"use client";

import { BookCover } from "@/components/common/BookCover";
import { useCutOff } from "@/hooks/use-cut-off";
import { bookNumber, onPicture, placeBooks, titleSize } from "@/lib/bookshelves";
import type { PlacedBook, PublicBook, RoomShelves } from "@/types/welcome.type";
import { cn } from "cn";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { OpenBook } from "./OpenBook";
import { Spine } from "./Spine";

const CLOTHS = 9;

// Neighbors never share a cloth: each is the one before's plus 1 to 4.
const clothsFor = (placed: readonly PlacedBook[]) => {
  let last = 0;
  return placed.map(({ book }) => {
    last = (last + 1 + (bookNumber(book) % 4)) % CLOTHS;
    return { "--cloth": `var(--cloth-${last})`, "--stamp": `var(--cloth-text-${last})` } as CSSProperties;
  });
};

// The books on a room's shelves (F32c), over its picture. A click takes one out and opens it.
export const Books = ({ room, books, className }: Readonly<{ room: RoomShelves; books: PublicBook[]; className?: string }>) => {
  const list = useRef<HTMLUListElement>(null);
  const cutOff = useCutOff(list);
  const placed = useMemo(() => placeBooks(room, books), [room, books]);
  const cloths = useMemo(() => clothsFor(placed), [placed]);
  const [taken, setTaken] = useState<{ index: number; place: HTMLElement } | null>(null);

  // Back in its place first, as a hidden one can't take the focus.
  const putBack = () => {
    flushSync(() => setTaken(null));
    taken?.place.focus({ preventScroll: true });
  };

  return (
    <>
      <ul ref={list} aria-label='Books on the shelves' className={cn("@container absolute inset-0", className)}>
        {placed.map((one, index) => {
          const { book, look, lean } = one;
          const { left, bottom, width, height } = onPicture(room, one);
          const style = {
            ...cloths[index],
            left: `${left}%`,
            bottom: `${bottom}%`,
            width: `${width}%`,
            height: `${height}%`,
            fontSize: `${(titleSize(one) / room.width) * 100}cqw`,
            rotate: `${lean}deg`,
            transformOrigin: lean < 0 ? "0 100%" : "100% 100%",
          } as CSSProperties;
          return (
            <li key={book.id} style={style} inert={cutOff.has(index)} className='absolute hover:z-10 has-focus-visible:z-10'>
              <button
                type='button'
                aria-label={`${book.title}, by ${book.authors.join(", ")}`}
                aria-haspopup='dialog'
                onClick={(event) => setTaken({ index, place: event.currentTarget })}
                style={{ visibility: taken?.index === index ? "hidden" : undefined }}
                className={cn(
                  "block size-full cursor-pointer rounded-[2px] shadow-[0_0_6px_1px_#000a,3px_0_7px_#0007] transition-transform focus-ring motion-reduce:transition-none",
                  look === "lying" ? "hover:translate-x-[5%] focus-visible:translate-x-[5%]" : "hover:-translate-y-[7%] focus-visible:-translate-y-[7%]",
                )}
              >
                {look === "cover" ? (
                  <span className='relative block size-full after:absolute after:inset-0 after:bg-linear-to-b after:from-[#ffb86a1a] after:to-[#0006]'>
                    <BookCover src={book.coverUrl} title={book.title} width={120} height={180} lazy className='size-full rounded-[2px]' />
                  </span>
                ) : (
                  <Spine title={book.title} isLying={look === "lying"} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {taken && <OpenBook placed={placed[taken.index]} place={taken.place} cloth={cloths[taken.index]} onBack={putBack} />}
    </>
  );
};
