import { BookCover } from "@/components/common/BookCover";
import type { YearFavorite } from "@/types/matrix.type";
import { cn } from "cn";
import Link from "next/link";
import { BARS_TITLE, BARS_TITLE_TIGHT } from "./MirroredBars";

const Favorite = ({
  year,
  favorite,
  isLeft,
  isOver,
}: Readonly<{
  year: number;
  favorite?: YearFavorite;
  isLeft: boolean;
  isOver: boolean;
}>) => (
  <li
    className={cn(
      "flex min-w-0 items-center gap-1.5 @4xl:gap-2.5",
      isLeft && "flex-row-reverse text-right",
    )}
  >
    <span className='sr-only'>{year}: </span>
    {favorite ? (
      <>
        <BookCover
          src={favorite.coverUrl}
          className='aspect-2/3 h-[calc(4.125rem+var(--page-extra)/4)] w-auto shadow-md @xs:h-[calc(4.6875rem+var(--page-extra)/4)] @4xl:h-[calc(5.625rem+var(--page-extra)/4)]'
          width={60}
          height={90}
        />
        <span
          className={cn(
            "flex min-w-0 grow flex-col text-sm leading-3.5 @4xl:text-base @4xl:leading-4",
            // The slanted letters end past their line, where they'd be cut.
            isLeft && "*:pr-1",
          )}
        >
          <Link
            href={`/books/${favorite.id}`}
            className='line-clamp-2 rounded-sm font-bold underline-offset-2 hover:underline focus-ring focus-visible:ring-inset'
          >
            {favorite.title}
          </Link>{" "}
          <span className='truncate text-muted-foreground'>
            {favorite.authors.join(", ")}
          </span>{" "}
          <span className='truncate'>{favorite.genre}</span>{" "}
          <span className='line-clamp-2 @xs:line-clamp-1 @4xl:line-clamp-2'>{favorite.trope}</span>
        </span>
      </>
    ) : (
      <span className='grow px-1 text-center text-base leading-4.5 text-muted-foreground'>
        {isOver ? "None chosen" : "Not decided yet"}
      </span>
    )}
  </li>
);

// The books of both years, once either has one: the winner of its matrix (asked by the
// user). The covers meet in the middle, each on its year's side, as the bars above.
export const YearFavorites = ({
  year,
  favorites,
  isPast,
}: Readonly<{ year: number; favorites: YearFavorite[]; isPast: boolean }>) => {
  const of = (wanted: number) => favorites.find((one) => one.year === wanted);
  return (
    <>
      <p aria-hidden className={cn(BARS_TITLE, BARS_TITLE_TIGHT)}>
        Books of the year
      </p>
      <ul
        aria-label='Books of the year'
        className='grid grid-cols-2 gap-1.5 pt-0.5 @4xl:gap-2.5'
      >
        <Favorite year={year - 1} favorite={of(year - 1)} isLeft isOver />
        <Favorite
          year={year}
          favorite={of(year)}
          isLeft={false}
          isOver={isPast}
        />
      </ul>
    </>
  );
};
