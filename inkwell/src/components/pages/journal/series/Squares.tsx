import { SQUARES_PER_LINE } from "@/server/series/series.rules";
import type { TrackedSeries } from "@/types/series.type";
import { cn } from "cn";
import { BookSquare } from "./BookSquare";

// "7 books, 3 chosen, 2 read": what the squares show at a glance.
const summary = ({ bookCount, books }: TrackedSeries) => {
  const read = books.filter(({ paint }) => paint).length;
  return `${bookCount} ${bookCount === 1 ? "book" : "books"}, ${books.length} chosen, ${read} read`;
};

// A series' books, as squares joined in a row like the user's paper ones (11d):
// in ink for one the reader has, in pencil for one they don't, and painted once
// it's read. A last line that isn't full is on the right, under the end of the
// one before. An empty square opens the dialog to choose the books; one of them
// is enough for the keyboard and screen readers.
export const Squares = ({
  series,
  onChoose,
}: Readonly<{
  series: TrackedSeries;
  // Without it, the books can't be changed.
  onChoose?: (button: HTMLElement) => void;
}>) => {
  const { bookCount, books, name } = series;
  const columns = Math.min(bookCount, SQUARES_PER_LINE);
  const inLastLine = bookCount % columns;
  const bookIn = new Map(books.map((book) => [book.square, book]));
  const squares = Array.from({ length: bookCount }, (_, index) => index + 1);
  const firstEmpty = squares.find((square) => !bookIn.has(square));
  return (
    <ul
      aria-label={`${name}: ${summary(series)}`}
      className='ml-auto grid w-fit shrink-0 pt-px pl-px'
      style={{ gridTemplateColumns: `repeat(${columns}, 1.5rem)` }}
    >
      {squares.map((square) => {
        const book = bookIn.get(square);
        const isSpare = !book && (!onChoose || square !== firstEmpty);
        return (
          <li
            key={square}
            aria-hidden={isSpare || undefined}
            // Each over the edge of the one before, so there's one line between
            // them, and ink over pencil.
            className={cn(
              "relative -mt-px -ml-px h-6 border border-abbey-500",
              book?.isInk && "z-10 border-foreground",
            )}
            style={
              inLastLine > 0 && square === bookCount - inLastLine + 1
                ? { gridColumnStart: columns - inLastLine + 1 }
                : undefined
            }
          >
            {book && <BookSquare book={book} onChoose={onChoose} />}
            {!book && onChoose && (
              <button
                type='button'
                tabIndex={isSpare ? -1 : undefined}
                aria-label={isSpare ? undefined : `Choose books for ${name}`}
                onClick={(event) => onChoose(event.currentTarget)}
                className='absolute inset-0 cursor-pointer hover:bg-anzac-300/25 focus-ring focus-visible:ring-inset'
              />
            )}
          </li>
        );
      })}
    </ul>
  );
};
