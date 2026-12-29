import { MissingPages } from "@/components/common/MissingPages";
import { booksPerSpine } from "@/lib/added-spines";
import { FORMAT_LABELS } from "@/lib/formats";
import { differenceText } from "@/lib/year-text";
import { currentYear } from "@/server/goals/goal.rules";
import type {
  Compared,
  ThenVsNow as Comparison,
  ListedBook,
} from "@/types/stats.type";
import { MirroredBars } from "./MirroredBars";

// More in one pile would be too thin to tell apart.
const MOST_IN_PILE = 25;

// A book's height when there's room, and the room its year's text needs.
const BOOK_REM = 0.75;
const TEXT_REM = 7.5;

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
}: Readonly<{
  year: number;
  books: number;
  pages: number | null;
  missing: ListedBook[];
  most: number;
  color: string;
}>) => (
  <li className='flex min-h-0 items-end gap-2 px-1 @xs:justify-center'>
    <Pile count={books} most={most} color={color} />
    <span className='flex min-w-11 flex-col pb-1.5 text-base leading-4'>
      <span className='text-xl leading-6 font-bold'>{year}</span>{" "}
      <span className='text-4xl leading-8 font-bold'>
        {books.toLocaleString("en-US")}
      </span>{" "}
      <span>{books === 1 ? "book" : "books"}</span>{" "}
      <span className='relative w-max text-lg leading-6 font-bold @xs:text-xl'>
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
  byDay = "",
}: Readonly<{
  compared: Compared;
  unit: "book" | "page";
  year: number;
  byDay?: string;
}>) => {
  const difference = differenceText(compared, unit);
  const isPart = year >= currentYear() && compared.whole !== null;
  return (
    <p className='text-center text-sm leading-5 whitespace-nowrap @xs:text-lg @xs:leading-5.5'>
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

function nothingText(year: number) {
  const current = currentYear();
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
  compared: { books, pages, missing, formats, genres },
}: Readonly<{ year: number; compared: Comparison }>) => {
  if (books.before === null) {
    return (
      <p className='text-center text-lg text-balance text-muted-foreground'>
        {nothingText(year)}
      </p>
    );
  }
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
          maxHeight: `${Math.min(14, Math.max(TEXT_REM, tallest * BOOK_REM + 0.25))}rem`,
        }}
        className='grid min-h-0 grow grid-cols-2 grid-rows-1 border-b-4 border-(--shelf)'
      >
        <YearPile
          year={years.before}
          books={books.before}
          pages={pages.before}
          missing={missing.before}
          most={most}
          color={BEFORE}
        />
        <YearPile
          year={year}
          books={now}
          pages={pages.now}
          missing={missing.now}
          most={most}
          color={NOW}
        />
      </ul>
      <div className='shrink-0 pt-1.5'>
        <div className="mb-5">
          <Difference
            compared={books}
            unit='book'
            year={year}
            byDay={year < currentYear() ? "" : " by this day"}
          />
          <Difference compared={pages} unit='page' year={year} />
        </div>
        <MirroredBars
          title='Formats'
          years={years}
          colors={colors}
          rows={formats.map(({ of, ...counts }) => ({
            name: of ? FORMAT_LABELS[of].title : "Not owned",
            ...counts,
          }))}
        />
        <MirroredBars
          title='Genres'
          years={years}
          colors={colors}
          rows={genres.map(({ of, ...counts }) => ({
            name: of ?? "Other",
            ...counts,
          }))}
        />
      </div>
    </div>
  );
};
