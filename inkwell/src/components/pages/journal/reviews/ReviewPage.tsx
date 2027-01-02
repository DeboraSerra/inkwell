import { BookCover } from "@/components/common/BookCover";
import { notYet } from "@/lib/year-text";
import type { Review } from "@/types/reviews.type";
import { cn } from "cn";
import type { ReactNode } from "react";
import { ReadFormats } from "./ReadFormats";
import { ReadRatings } from "./ReadRatings";
import { Thoughts } from "./Thoughts";

// All of a line, which otherwise has two details.
const WHOLE = "col-span-2";

// A detail written on its line, left blank when it isn't known.
const Detail = ({
  name,
  children,
  className,
}: Readonly<{ name: string; children: ReactNode; className?: string }>) => (
  <div
    className={cn(
      "flex min-w-0 gap-1.5 @max-xs:gap-1 border-b border-foreground/50",
      className,
    )}
  >
    <dt className='shrink-0 text-muted-foreground'>{name}</dt>
    <dd className='min-w-0 truncate pr-1 font-bold'>
      {children ?? <span className='sr-only'>not known</span>}
    </dd>
  </div>
);

// Hidden from screen readers while there's nothing in it, as the quotes are until 11.2d.
const Box = ({
  name,
  className,
  children,
}: Readonly<{ name: string; className?: string; children?: ReactNode }>) => (
  <div
    aria-hidden={!children}
    className={cn("relative rounded-2xl border border-foreground", className)}
  >
    {children}
    <span className='pointer-events-none absolute -top-3 right-3 rounded-lg border border-foreground bg-background px-3 text-base leading-5.5 @4xl:text-lg @4xl:leading-5.5'>
      {name}
    </span>
  </div>
);

// A finished read's review (11.2a), with a look chosen by the user: what's known of the book
// on ruled lines beside its cover, and boxes for the rest. It fills the page at any size.
export const ReviewPage = ({
  year,
  current,
  review,
}: Readonly<{ year: number; current: number; review?: Review }>) => {
  if (!review)
    return (
      <p className='text-center'>No books finished {notYet(year, current)}.</p>
    );
  return (
    <div className='flex h-[calc(28.5rem+var(--page-extra))] flex-col gap-5 @4xl:mb-3 @4xl:h-[calc(29.25rem+var(--page-extra))]'>
      <div className='flex gap-3 @4xl:gap-6'>
        <div className='flex shrink-0 flex-col items-center gap-1 @4xl:gap-1.5'>
          <div className='relative flex flex-col items-center gap-1 @4xl:gap-1.5'>
            <BookCover
              src={review.coverUrl}
              width={104}
              height={156}
              className='h-30 w-20 border border-foreground @max-xs:h-24 @max-xs:w-16 @4xl:h-39 @4xl:w-26'
            />
          </div>
          <ReadRatings read={review} />
        </div>
        <dl className='grid min-w-0 grow grid-cols-[5fr_7fr] content-start text-base leading-6 @max-xs:grid-cols-[minmax(4.5rem,auto)_1fr] @max-xs:text-[0.9375rem] @4xl:text-xl @4xl:leading-7.5'>
          <Detail name='title' className={WHOLE}>
            {review.title}
          </Detail>
          <Detail name='author' className={WHOLE}>
            {review.authors.join(", ") || null}
          </Detail>
          <Detail name='genre' className={WHOLE}>
            {review.genre}
          </Detail>
          <Detail name='year'>{review.publishedYear}</Detail>
          <Detail name='length'>{review.length}</Detail>
          <Detail name='from'>{review.started}</Detail>
          <Detail name='to'>{review.finished}</Detail>
          <div className='col-span-2 mt-1 flex items-center'>
            <dt className='sr-only'>format</dt>
            <dd>
              <ReadFormats read={review} />
            </dd>
          </div>
        </dl>
      </div>
      <Box name='Quotes' className={cn("h-24 shrink-0 @4xl:h-28", "-mt-4")} />
      <Box name='Thoughts' className='min-h-0 grow'>
        <Thoughts review={review} />
      </Box>
    </div>
  );
};
