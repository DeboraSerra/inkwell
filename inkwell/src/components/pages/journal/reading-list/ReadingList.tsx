import { BookFormat } from "@/generated/prisma/enums";
import { FORMAT_LABELS } from "@/lib/formats";
import { reviewPath } from "@/lib/journal-pages";
import { ratingWords } from "@/lib/rating-words";
import { notYet } from "@/lib/year-text";
import { cardBooks, READS_PER_CARD } from "@/server/reading-list/reading-list.rules";
import { Stars } from "@/components/common/Rating/Stars";
import type { ListedRead } from "@/types/reading-list.type";
import { cn } from "cn";
import Link from "next/link";
import { useId } from "react";

// How each stamp landed, and its ink.
const STAMPS = [
  "-rotate-[4deg]",
  "rotate-2 translate-x-0.5",
  "-rotate-[1.5deg] -translate-x-0.5",
  "rotate-[3.5deg]",
  "-rotate-[2.5deg]",
  "rotate-1 -translate-x-px",
];
const INKS = ["text-(--stamp-1)", "text-(--stamp-3)", "text-(--stamp-2)"];

const ROW = "flex border-b border-(--card-line)";
const DATE_CELL = "w-20 shrink-0 border-r border-(--card-rule)/60 @4xl:w-22";

// Above the stars, chosen by the user (F14), always in the same order.
const Formats = ({ formats }: Readonly<{ formats: ListedRead["formats"] }>) => {
  const owned = Object.values(BookFormat).filter((format) => formats.includes(format));
  return (
    owned.length > 0 && (
      <span className='flex shrink-0 gap-0.5 pr-px text-muted-foreground -mt-3 -mr-2 @4xl:-mt-5 [&_svg]:size-2.5 @4xl:[&_svg]:size-3'>
        {owned.map((format) => (
          <span key={format} aria-hidden>
            {FORMAT_LABELS[format].label}
          </span>
        ))}
        <span className='sr-only'>{owned.map((format) => FORMAT_LABELS[format].title).join(", ")}</span>
      </span>
    )
  );
};

// Opens the read's review, which comes back to this line (use-page-turn.ts).
const Line = ({ read, path, place, ink }: Readonly<{ read: ListedRead; path: string; place: number; ink: string }>) => (
  <li className={ROW}>
    <Link href={path} prefetch={false} scroll={!path.startsWith("/journal/")} data-keeps-place className='group/line flex min-w-0 grow focus-ring focus-visible:ring-inset'>
      <span className={cn(DATE_CELL, "flex flex-col items-center justify-center text-sm leading-3.5 whitespace-nowrap text-muted-foreground")}>
        <span
          style={{ filter: `url(#${ink})` }}
          className={cn("font-typed text-[0.8125rem] leading-4 font-bold tracking-wide uppercase @4xl:text-[0.9375rem]", STAMPS[place % STAMPS.length], INKS[place % INKS.length])}
        >
          <span className='sr-only'>Finished</span>{" "}
          {read.finished}
        </span>{" "}
        {read.started && <span>from {read.started}</span>}
      </span>{" "}
      <span className='flex min-w-0 grow flex-col justify-center px-1.5 @xs:px-2'>
        <span className='flex items-center justify-between gap-1 text-lg leading-5.5 @xs:gap-2 @4xl:text-xl @4xl:leading-6'>
          <span className='min-w-0 truncate pr-1 font-bold underline-offset-2 group-hover/line:underline'>{read.title}</span>{" "}
          <Formats formats={read.formats} />
        </span>{" "}
        <span className='flex items-center justify-between gap-1 text-base leading-4.5 @xs:gap-2 text-muted-foreground'>
          <span className='min-w-0 truncate pr-1'>{read.authors.join(", ")}</span>
          <Stars rating={read.rating} size='size-3 @xs:size-3.5 @4xl:size-4' />{" "}
          <span className='sr-only'>{ratingWords(read.rating)}</span>
        </span>
      </span>
    </Link>
  </li>
);

// "1–8 of 71", or "71 of 71" with a single book on the card (F30).
const CardCount = ({ card, total }: Readonly<{ card: number; total: number }>) => {
  if (total === 0) return <span>0 books</span>;
  const { first, last } = cardBooks(card, total);
  const isOne = first === last;
  return (
    <span>
      <span aria-hidden>
        {isOne ? first : `${first}–${last}`} of {total}
      </span>
      <span className='sr-only'>{isOne ? `Book ${first} of ${total}` : `Books ${first} to ${last} of ${total}`}</span>
    </span>
  );
};

// A card of the year's finished reads (11k1), as a library's borrowing card: the day each
// was finished stamped on it, its lines ruled down to the last. Without the reviews in the
// notebook (F39), a line opens the book's own page.
export const ReadingList = ({
  year,
  current,
  reads,
  card,
  total,
  hasReviews = true,
}: Readonly<{ year: number; current: number; reads: ListedRead[]; card: number; total: number; hasReviews?: boolean }>) => {
  const ink = useId();
  const blanks = Array.from({ length: READS_PER_CARD - Math.max(1, reads.length) }, (_, index) => index);
  return (
    <div className='relative -rotate-[0.4deg] overflow-hidden rounded-t-lg rounded-b-sm border border-border shadow-md library-card'>
      <svg aria-hidden className='absolute size-0'>
        {/* Uneven ink, as a stamp leaves it. */}
        <filter id={ink} x='-5%' y='-10%' width='110%' height='120%'>
          <feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='3' result='noise' />
          <feColorMatrix in='noise' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.2 0 0 0 2.65' result='gaps' />
          <feComposite in='SourceGraphic' in2='gaps' operator='in' />
        </filter>
      </svg>
      <span aria-hidden className='absolute top-1.5 left-1/2 size-2 -translate-x-1/2 rounded-full bg-merino-200 shadow-[inset_1px_1px_1px_#0006]' />
      <div className='px-2.5 pt-1.5 pb-1 font-typed'>
        <div className='flex justify-between text-[0.6875rem] leading-3'>
          <span>Card no. {card}</span>
          <CardCount card={card} total={total} />
        </div>
        <p className='text-center text-[0.9375rem] leading-5 font-bold tracking-[0.2em] uppercase'>Inkwell Library</p>
      </div>
      <div aria-hidden className='flex border-y-2 border-(--card-rule) font-typed text-[0.6875rem] leading-4.5 font-bold'>
        <span className={cn(DATE_CELL, "text-center")}>Finished</span>
        <span className='grow pl-2'>Title &amp; author</span>
        <span className='pr-4'>Rating</span>
      </div>
      {/* Eight lines fill the page, up to a line's own size. */}
      <ol aria-label='Finished books' className='grid grid-cols-1 auto-rows-[min(4.5rem,calc((24.25rem+var(--page-extra))/8))]'>
        {reads.map((read, place) => (
          <Line key={read.id} read={read} path={hasReviews ? reviewPath(year, read.id) : `/books/${read.bookId}`} place={place} ink={ink} />
        ))}
        {reads.length === 0 && (
          <li className={cn(ROW, "items-center justify-center text-lg text-muted-foreground")}>No books finished {notYet(year, current)}.</li>
        )}
        {blanks.map((blank) => (
          <li key={blank} aria-hidden className={ROW}>
            <span className={DATE_CELL} />
          </li>
        ))}
      </ol>
    </div>
  );
};
