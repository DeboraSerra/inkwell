import { BookCover } from "@/components/common/BookCover";
import { Button } from "@/components/ui/button";
import { useBookFlight } from "@/hooks/use-book-flight";
import { titleSize } from "@/lib/bookshelves";
import type { PlacedBook } from "@/types/welcome.type";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import type { CSSProperties } from "react";
import { BookCard, TitlePage } from "./BookPages";
import { Spine } from "./Spine";

// A book taken off its shelf (F32d): it slides out, turns to its cover, then opens in the
// middle of the window. Escape, the button or a click beside it puts it back. Its pages are
// always a little smaller than its covers.
export const OpenBook = ({
  placed,
  place,
  cloth,
  onBack,
}: Readonly<{ placed: PlacedBook; place: HTMLElement; cloth: CSSProperties; onBack: () => void }>) => {
  const { book } = placed;
  const { flight, setBook, setCover, isClosing, close } = useBookFlight(place, placed, onBack);
  const { width, height, depth, hasCardInCover, frames, coverFrames } = flight;
  const [length, thickness] = placed.look === "lying" ? [placed.width, placed.height] : [placed.height, placed.width];
  // As on the shelf, then squeezed to the book's depth.
  const spineWidth = placed.look === "cover" ? depth : (height * thickness) / length;
  return (
    <Dialog.Root open onOpenChange={(isOpen) => !isOpen && close()}>
      <Dialog.Portal>
        <Dialog.Backdrop className={cn("fixed inset-0 z-50 bg-black/70 transition-opacity duration-700 animate-in fade-in-0", isClosing && "opacity-0")} />
        <Dialog.Popup className='fixed inset-0 z-50 overflow-hidden outline-none' onClick={(event) => event.target === event.currentTarget && close()}>
          <Dialog.Close render={<Button className={cn("absolute top-4 right-4 z-10 transition-opacity", isClosing && "opacity-0")} />}>Put it back</Dialog.Close>
          <div
            ref={setBook}
            style={{ ...cloth, width, height, transform: frames.at(-1) }}
            className='notebook absolute top-0 left-0 origin-left bg-transparent text-foreground transform-3d'
          >
            <div aria-hidden style={{ width: depth, left: -depth / 2 }} className='absolute top-0 h-full transform-[rotateY(-90deg)] backface-hidden'>
              <div style={{ width: spineWidth, scale: `${depth / spineWidth} 1`, fontSize: (titleSize(placed) / length) * height }} className='h-full origin-left'>
                <Spine title={book.title} />
              </div>
            </div>
            <div style={{ transform: `translateZ(${depth / 2 - 1}px)` }} className='absolute inset-0 rounded-r-md bg-(--cloth) py-2 pr-2'>
              {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it */}
              <section aria-label='Inside the book' tabIndex={0} className='@container size-full overflow-y-auto overscroll-contain rounded-r-sm bg-background [scrollbar-color:var(--cloth)_transparent] [scrollbar-width:thin] shadow-[inset_26px_0_24px_-20px_#0007] focus-ring focus-visible:ring-inset'>
                <TitlePage book={book} hasCard={!hasCardInCover} />
              </section>
            </div>
            <div ref={setCover} style={{ transform: coverFrames.at(-1) }} className='pointer-events-none absolute inset-0 origin-left transform-3d'>
              <div aria-hidden className='absolute inset-0 overflow-hidden rounded-r-md bg-(--cloth) backface-hidden'>
                {/* The shelf's picture of a book facing out is already here while the large one loads. */}
                {placed.look === "cover" && <BookCover src={book.coverUrl} title={book.title} width={120} height={180} className='absolute inset-0 size-full rounded-none' />}
                <BookCover src={book.coverUrl} title={book.title} width={460} height={653} className='absolute inset-0 size-full rounded-none' />
              </div>
              <div className='absolute inset-0 rounded-l-md bg-(--cloth) py-2 pl-2 transform-[rotateY(180deg)] backface-hidden'>
                <div className='grid size-full place-items-center rounded-l-sm endpaper p-8 shadow-[inset_-26px_0_24px_-20px_#0007]'>
                  {hasCardInCover && <BookCard book={book} className='w-full max-w-80 -rotate-1' />}
                </div>
              </div>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
