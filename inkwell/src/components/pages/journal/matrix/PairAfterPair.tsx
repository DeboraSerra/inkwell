import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePairAfterPair } from "@/hooks/use-pair-after-pair";
import { booksOf } from "@/lib/matrix-pairs";
import type { Matrix, MatrixPair } from "@/types/matrix.type";
import { useEffect, useRef } from "react";
import { BookOption } from "./BookOption";

// A tap this soon after a pair shows was meant for the one before it.
const TOO_SOON_MS = 250;

const Pairs = ({ year, matrix, first, onDone }: Readonly<{ year: number; matrix: Matrix; first: MatrixPair; onDone: () => void }>) => {
  const { pair, winner, left, isOnlyChange, canSkip, canGoBack, choose, skip, goBack } = usePairAfterPair(year, matrix, first, onDone);
  const shownAt = useRef(0);
  const key = pair?.join("-");
  // biome-ignore lint/correctness/useExhaustiveDependencies: counted again for each pair
  useEffect(() => {
    shownAt.current = performance.now();
  }, [key]);
  const chooseNow = (month: number) => {
    if (performance.now() - shownAt.current >= TOO_SOON_MS) choose(month);
  };

  if (!pair) return null;
  const books = booksOf(matrix, pair);
  return (
    <>
      <DialogTitle>Which did you like more?</DialogTitle>
      {!isOnlyChange && <DialogDescription>{left} left</DialogDescription>}
      {/* The books change under the same two buttons, which keep the focus. */}
      <p role='status' className='sr-only'>
        {books.map(({ book }) => book.title).join(" or ")}
      </p>
      <div className='grid grid-cols-2 gap-2'>
        {books.map((book) => (
          <BookOption
            key={book.month === pair[0] ? "first" : "second"}
            book={book}
            isChosen={book.month === winner}
            onChoose={() => chooseNow(book.month)}
          />
        ))}
      </div>
      {!isOnlyChange && (
        <div className='flex justify-between'>
          <Button variant='ghost' size='lg' disabled={!canGoBack} focusableWhenDisabled className='aria-disabled:pointer-events-none aria-disabled:opacity-50' onClick={goBack}>
            Previous
          </Button>
          {canSkip && (
            <Button variant='ghost' size='lg' onClick={skip}>
              {winner ? "Next" : "Skip"}
            </Button>
          )}
        </div>
      )}
    </>
  );
};

// What a square of the matrix opens (11h5): its two books, then those of each pair not
// chosen yet. It closes after the last, and can be closed at any time, since each choice is
// saved at once.
export const PairAfterPair = ({
  year,
  matrix,
  first,
  isOpen,
  onClose,
  focusAfter,
}: Readonly<{ year: number; matrix: Matrix; first: MatrixPair; isOpen: boolean; onClose: () => void; focusAfter: () => HTMLElement | null | undefined }>) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent finalFocus={focusAfter}>
      <Pairs year={year} matrix={matrix} first={first} onDone={onClose} />
    </DialogContent>
  </Dialog>
);
