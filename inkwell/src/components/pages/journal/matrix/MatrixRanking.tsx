import { BookCover } from "@/components/common/BookCover";
import type { Matrix } from "@/types/matrix.type";
import { cn } from "cn";

// As many as fit beside the others when the first place is shared.
const MOST_COVERS = 3;

// Under the matrix (asked by the user): the winner's cover, and a small chart of every
// book's wins, most first. The bars are one light color, as titles run past them. When the
// year's winner is celebrated, its cover comes forward while the rest fades.
export const MatrixRanking = ({ matrix: { books, choices, places }, pairCount }: Readonly<{ matrix: Matrix; pairCount: number }>) => {
  const ranked = places.flatMap(({ month, wins, place }) => {
    const book = books.find((one) => one.month === month)?.book;
    return book ? [{ month, wins, place, book }] : [];
  });
  const winners = ranked.filter(({ place }) => place === 1).slice(0, MOST_COVERS);
  const most = Math.max(...ranked.map(({ wins }) => wins));
  return (
    <div className='mt-1.5 flex items-start gap-3 @4xl:mt-2 @4xl:gap-4'>
      <div className='shrink-0'>
        <div aria-hidden className='relative flex group-data-[celebration=playing]/matrix:z-10'>
          {winners.map(({ month, book }, index) => (
            <BookCover
              key={month}
              src={book.coverUrl}
              title={book.title}
              isTitleLarge
              className={cn("aspect-2/3 h-[calc(7.75rem+var(--page-extra)/8)] w-auto origin-bottom-left shadow-md group-data-[celebration=playing]/matrix:animate-winner-cover", index > 0 && "-ml-10")}
              width={100}
              height={150}
            />
          ))}
        </div>
        {/* Under the cover, which leaves the chart all the height there is. */}
        <p className='mt-1 text-center text-sm leading-none group-data-[celebration=playing]/matrix:animate-mosaic-fade @4xl:text-base @4xl:leading-none'>
          {choices.length} of {pairCount} chosen
        </p>
      </div>
      <ol aria-label={choices.length === pairCount ? "Wins" : "Wins so far"} className='min-w-0 grow text-sm leading-none group-data-[celebration=playing]/matrix:animate-mosaic-fade @4xl:text-base @4xl:leading-none'>
        {ranked.map(({ month, wins, place, book }) => (
          <li key={month} className={cn("flex h-[0.78rem] items-center gap-1.5 pb-px @max-xs:h-4 @md:h-3.5 @4xl:h-[calc(0.8125rem+var(--page-extra)/28)]", place === 1 && "font-bold")}>
            <span className='relative flex h-full min-w-0 grow items-center'>
              <span aria-hidden style={{ width: `${(wins / most) * 100}%` }} className='absolute inset-y-0 left-0 min-w-0.5 bg-(--matrix-month-2)' />
              <span className='relative truncate pl-1'>{book.title}</span>
            </span>
            <span className='w-4 shrink-0 text-right'>
              <span className='sr-only'>: </span>
              {wins}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
};
