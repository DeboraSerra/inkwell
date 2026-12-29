import { BookCover } from "@/components/common/BookCover";
import type { Matrix } from "@/types/matrix.type";
import { cn } from "cn";

// As many as fit beside the others when the first place is shared.
const MOST_COVERS = 3;

// Under the matrix (asked by the user): the winner's cover, and the other books in the
// order of their wins. Only "so far" until every pair is chosen.
export const MatrixRanking = ({ matrix: { books, places }, isDone }: Readonly<{ matrix: Matrix; isDone: boolean }>) => {
  const ranked = places.flatMap(({ month, place }) => {
    const book = books.find((one) => one.month === month)?.book;
    return book ? [{ month, place, book }] : [];
  });
  const winners = ranked.filter(({ place }) => place === 1).slice(0, MOST_COVERS);
  const others = ranked.slice(winners.length);
  return (
    <div className='flex items-start gap-3 @4xl:gap-4'>
      <div aria-hidden className='flex shrink-0'>
        {winners.map(({ month, book }, index) => (
          <BookCover
            key={month}
            src={book.coverUrl}
            title={book.title}
            isTitleLarge
            className={cn("aspect-2/3 h-[calc(7.75rem+var(--page-extra)/8)] w-auto shadow-md", index > 0 && "-ml-10")}
            width={100}
            height={150}
          />
        ))}
      </div>
      <div className='min-w-0 grow text-base leading-4.5 @4xl:text-lg @4xl:leading-5'>
        <p className='truncate font-bold'>
          {winners.length > 1 ? "Winners" : "Winner"}
          {!isDone && " so far"}: {winners.map(({ book }) => book.title).join(", ")}
        </p>
        {others.length > 0 && (
          <ul aria-label='The others, by wins' className='grid grid-flow-col grid-cols-2 grid-rows-6 gap-x-3'>
            {others.map(({ month, place, book }) => (
              <li key={month} className='flex min-w-0 gap-1'>
                <span className='w-5 shrink-0 text-right'>{place}.</span>
                <span className='truncate'>{book.title}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
