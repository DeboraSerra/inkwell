import { MissingPages } from "@/components/common/MissingPages";
import { booksPerSpine } from "@/lib/added-spines";
import { FORMAT_LABELS } from "@/lib/formats";
import { differenceText } from "@/lib/year-text";
import type {
  Compared,
  ThenVsNow as Comparison,
  ListedBook,
} from "@/types/stats.type";
import type { YearFavorite } from "@/types/matrix.type";
import { cn } from "cn";
import { MirroredBars } from "./MirroredBars";
import { YearFavorites } from "./YearFavorites";

// More in one pile would be too thin to tell apart.
const MOST_IN_PILE = 25;

// A book's height when there's room, the most a pile takes from the rest of the page (asked
// by the user), and the room its year's text needs.
const BOOK_REM = 0.5;
const PILE_REM = 9;
const TEXT_REM = 7.5;
const TIGHT_TEXT_REM = 5.75;

const BEFORE = "var(--color-anzac-400)";
const NOW = "var(--foreground)";

const Pile = ({
  count,
  most,
  color,
}: Readonly<{ count: number; most: number; color: string }>) => {
  const perBook = booksPerSpine(most, MOST_IN_PILE);
  return (
    <span
      aria-hidden
      className='flex h-full w-12 flex-col justify-end @xs:w-15 @4xl:w-20'
    >
      {Array.from({ length: Math.ceil(count / perBook) }, (_, place) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a book in the pile is only its place.
          key={place}
          style={{
            height: `${100 / Math.ceil(most / perBook)}%`,
            maxHeight: `${BOOK_REM}rem`,
            marginInline: `${(place * 5) % 6}px ${(place * 3) % 7}px`,
            backgroundColor: color,
          }}
          className='rounded-[1px] border-t border-background'
        />
      ))}
    </span>
  );
};

const YearPile = ({
  year,
  books,
  pages,
  missing,
  most,
  color,
  isTight,
}: Readonly<{
  year: number;
  books: number;
  pages: number | null;
  missing: ListedBook[];
  most: number;
  color: string;
  isTight: boolean;
}>) => (
  <li className='flex min-h-0 items-end gap-2 px-1 @xs:justify-center'>
    <Pile count={books} most={most} color={color} />
    <span
      className={cn(
        "flex min-w-11 flex-col pb-1.5 text-base leading-4",
        isTight && "pb-0.5 text-sm leading-3",
      )}
    >
      <span className={cn("text-xl leading-6 font-bold", isTight && "text-lg leading-4.5")}>{year}</span>{" "}
      <span className={cn("text-4xl leading-8 font-bold", isTight && "text-3xl leading-6.5")}>
        {books.toLocaleString("en-US")}
      </span>{" "}
      <span>{books === 1 ? "book" : "books"}</span>{" "}
      <span className={cn("relative w-max text-lg leading-6 font-bold", isTight ? "leading-4.5" : "@xs:text-xl")}>
        {pages === null ? (
          <>
            <span aria-hidden>–</span>
            <span className='sr-only'>unknown</span>
          </>
        ) : (
          pages.toLocaleString("en-US")
        )}
        {missing.length > 0 && (
          <span className='absolute -top-2.5 left-full leading-none font-normal text-(--pencil)'>
            <MissingPages books={missing} when={`in ${year}`} />
          </span>
        )}
      </span>{" "}
      <span>{pages === 1 ? "page" : "pages"}</span>
    </span>
  </li>
);

// "4 books more by this day · 42 in all of 2025". A past year is compared whole.
const Difference = ({
  compared,
  unit,
  year,
  current,
  byDay = "",
  isTight,
}: Readonly<{
  compared: Compared;
  unit: "book" | "page";
  year: number;
  current: number;
  byDay?: string;
  isTight: boolean;
}>) => {
  const difference = differenceText(compared, unit);
  const isPart = year >= current && compared.whole !== null;
  return (
    <p
      className={cn(
        "text-center text-sm whitespace-nowrap",
        isTight ? "leading-4 @xs:text-base @xs:leading-4.5" : "leading-5 @xs:text-lg @xs:leading-5.5",
      )}
    >
      {difference ? `${difference}${byDay}` : `no ${unit}s to compare`}
      {isPart && (
        <span className='text-muted-foreground'>
          {" · "}
          {compared.whole?.toLocaleString("en-US")} in all of {year - 1}
        </span>
      )}
    </p>
  );
};

function nothingText(year: number, current: number) {
  if (year < current)
    return `No books finished in ${year - 1}, so there's nothing to compare ${year} with.`;
  if (year > current)
    return `Once ${year} starts, it's compared here with ${year - 1}.`;
  return `No books finished in ${year - 1}, so there's nothing to compare yet. Next year, ${year + 1} is compared here with ${year}.`;
}

// The notebook's year against the one before it (11i5, 11i6), up to the same day while it
// isn't over. Fewer isn't shown as worse.
export const ThenVsNow = ({
  year,
  current,
  compared: { books, pages, missing, formats, genres },
  favorites = [],
}: Readonly<{
  year: number;
  current: number;
  compared: Comparison;
  // Those of the two years that have one.
  favorites?: YearFavorite[];
}>) => {
  if (books.before === null) {
    return (
      <p className='text-center text-lg text-balance text-muted-foreground'>
        {nothingText(year, current)}
      </p>
    );
  }
  // Everything is a little smaller to leave room for the covers.
  const isTight = favorites.length > 0;
  const now = books.now ?? 0;
  const most = Math.max(1, now, books.before);
  const tallest = Math.ceil(most / booksPerSpine(most, MOST_IN_PILE));
  const years = { before: year - 1, now: year };
  const colors = { before: BEFORE, now: NOW };
  return (
    <div className='flex h-[calc(27.5rem+var(--page-extra))] flex-col @4xl:h-[calc(28rem+var(--page-extra))]'>
      <ul
        aria-label='Books and pages'
        // No taller than the piles, so they start right under the title.
        style={{
          maxHeight: `${Math.min(PILE_REM, Math.max(isTight ? TIGHT_TEXT_REM : TEXT_REM, tallest * BOOK_REM + 0.25))}rem`,
        }}
        className='grid min-h-23 grow grid-cols-2 grid-rows-1 border-b-4 border-(--shelf)'
      >
        <YearPile
          year={years.before}
          books={books.before}
          pages={pages.before}
          missing={missing.before}
          most={most}
          color={BEFORE}
          isTight={isTight}
        />
        <YearPile
          year={year}
          books={now}
          pages={pages.now}
          missing={missing.now}
          most={most}
          color={NOW}
          isTight={isTight}
        />
      </ul>
      <div className={cn("shrink-0 pt-[calc(0.375rem+var(--page-extra)/16)]", isTight && "pt-[calc(0.125rem+var(--page-extra)/16)]")}>
        <div className={cn("mb-5", isTight && "mb-1")}>
          <Difference
            compared={books}
            unit='book'
            year={year}
            current={current}
            byDay={year < current ? "" : " by this day"}
            isTight={isTight}
          />
          <Difference compared={pages} unit='page' year={year} current={current} isTight={isTight} />
        </div>
        <MirroredBars
          title='Formats'
          isTight={isTight}
          years={years}
          colors={colors}
          rows={formats.map(({ of, ...counts }) => ({
            name: of ? FORMAT_LABELS[of].title : "Not owned",
            ...counts,
          }))}
        />
        <MirroredBars
          title='Genres'
          isTight={isTight}
          years={years}
          colors={colors}
          rows={genres.map(({ of, ...counts }) => ({
            name: of ?? "Other",
            ...counts,
          }))}
        />
        {isTight && (
          <YearFavorites
            year={year}
            favorites={favorites}
            isPast={year < current}
          />
        )}
      </div>
    </div>
  );
};
