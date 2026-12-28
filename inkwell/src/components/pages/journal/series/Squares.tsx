import { SQUARES_PER_LINE } from "@/server/series/series.rules";

// A series' books, as squares joined in a row like the user's paper ones (11d).
// All in pencil until its books are chosen (11d2). A last line that isn't full is
// on the right, under the end of the one before.
export const Squares = ({ count }: Readonly<{ count: number }>) => {
  const columns = Math.min(count, SQUARES_PER_LINE);
  const inLastLine = count % columns;
  return (
    <div
      role='img'
      aria-label={count === 1 ? "1 book" : `${count} books`}
      className='ml-auto grid w-fit shrink-0 pt-px pl-px'
      style={{ gridTemplateColumns: `repeat(${columns}, 1.5rem)` }}
    >
      {Array.from({ length: count }, (_, index) => (
        // Each over the edge of the one before, so there's one line between them.
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a square is its place
          key={index}
          className='-mt-px -ml-px h-6 border border-abbey-500'
          style={inLastLine > 0 && index === count - inLastLine ? { gridColumnStart: columns - inLastLine + 1 } : undefined}
        />
      ))}
    </div>
  );
};
