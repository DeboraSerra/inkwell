import { BookCover } from "@/components/common/BookCover";
import { bookNumber, onPicture, placeBooks, titleSize } from "@/lib/bookshelves";
import type { PlacedBook, PublicBook, RoomShelves } from "@/types/welcome.type";
import { cn } from "cn";
import type { CSSProperties } from "react";

const CLOTHS = 9;

// Neighbors never share a cloth: each is the one before's plus 1 to 4.
const clothsFor = (placed: readonly PlacedBook[]) => {
  let last = 0;
  return placed.map(({ book }) => {
    last = (last + 1 + (bookNumber(book) % 4)) % CLOTHS;
    return { "--cloth": `var(--cloth-${last})`, "--stamp": `var(--cloth-text-${last})` };
  });
};

const bands = "before:absolute before:border-(--stamp)/60 after:absolute after:border-(--stamp)/60";

// A closed book's back, bound in cloth, with its title stamped on it.
const Spine = ({ title, isLying }: Readonly<{ title: string; isLying: boolean }>) => (
  <span
    className={cn(
      "relative flex size-full items-center justify-center overflow-hidden font-typed leading-[1.1] font-semibold text-(--stamp)",
      bands,
      isLying
        ? "cloth-lying rounded-[2px] before:inset-y-0 before:left-[4%] before:w-[2%] before:border-x after:inset-y-0 after:right-[4%] after:w-[2%] after:border-x"
        : "cloth-spine rounded-t-[2px] @container-size before:inset-x-0 before:top-[4%] before:h-[2%] before:border-y after:inset-x-0 after:bottom-[4%] after:h-[2%] after:border-y",
    )}
  >
    {/* Turned, not written vertically: Safari cuts vertical text to two lines by writing it across. */}
    <span className={cn("flex shrink-0 items-center justify-center", isLying ? "w-[84%]" : "w-[84cqh] rotate-90")}>
      <span className='line-clamp-2 max-h-[2.1em] text-center text-balance'>{title}</span>
    </span>
  </span>
);

// The books on a room's shelves (F32c), over its picture. They're closed: opening one is F32d.
export const Books = ({ room, books, className }: Readonly<{ room: RoomShelves; books: PublicBook[]; className?: string }>) => {
  const placed = placeBooks(room, books);
  const cloths = clothsFor(placed);
  return (
    <ul aria-label='Books on the shelves' className={cn("@container absolute inset-0", className)}>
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
          <li key={book.id} style={style} className='absolute shadow-[0_0_6px_1px_#000a,3px_0_7px_#0007]'>
            <span className='sr-only'>{`${book.title}, by ${book.authors.join(", ")}`}</span>
            <span aria-hidden className='block size-full'>
              {look === "cover" ? (
                <span className='relative block size-full after:absolute after:inset-0 after:bg-linear-to-b after:from-[#ffb86a1a] after:to-[#0006]'>
                  <BookCover src={book.coverUrl} title={book.title} width={120} height={180} lazy className='size-full rounded-[2px]' />
                </span>
              ) : (
                <Spine title={book.title} isLying={look === "lying"} />
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
};
