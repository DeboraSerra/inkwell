import { BookCover } from "@/components/common/BookCover";
import { BookFormat } from "@/generated/prisma/enums";
import { FORMAT_LABELS } from "@/lib/formats";
import { notYet } from "@/lib/year-text";
import type { Review } from "@/types/reviews.type";
import { cn } from "cn";
import type { ReactNode } from "react";
import { ReadRatings } from "./ReadRatings";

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

// A circle to fill in for each format.
const Formats = ({ formats }: Readonly<{ formats: Review["formats"] }>) => (
  <div className='col-span-2 mt-1.5 flex items-center'>
    <dt className='sr-only'>format</dt>
    <dd className='flex gap-4 @4xl:gap-5'>
      {Object.values(BookFormat).map((format) => (
        <span
          key={format}
          aria-hidden
          className='flex items-center gap-1.5 [&_svg]:size-4 @4xl:[&_svg]:size-4.5'
        >
          <span
            className={cn(
              "size-3 rounded-full border border-foreground @4xl:size-3.5",
              formats.includes(format) && "bg-anzac-400",
            )}
          />
          {FORMAT_LABELS[format].label}
        </span>
      ))}
      <span className='sr-only'>
        {formats.map((format) => FORMAT_LABELS[format].title).join(", ") ||
          "not known"}
      </span>
    </dd>
  </div>
);

// Hidden from screen readers until there's something in it (11.2c, 11.2d).
const Box = ({
  name,
  className,
}: Readonly<{ name: string; className?: string }>) => (
  <div
    aria-hidden
    className={cn("relative rounded-2xl border border-foreground", className)}
  >
    <span className='absolute -top-3 left-1/2 -translate-x-1/2 rounded-lg border border-foreground bg-background px-3 text-base leading-5.5 @4xl:text-lg @4xl:leading-5.5'>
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
          <BookCover
            src={review.coverUrl}
            width={104}
            height={156}
            className='h-30 w-20 border border-foreground @max-xs:h-24 @max-xs:w-16 @4xl:h-39 @4xl:w-26'
          />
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
          <Formats formats={review.formats} />
        </dl>
      </div>
      <Box name='Quotes' className='h-24 shrink-0 @4xl:h-28' />
      <Box name='Thoughts' className='grow' />
    </div>
  );
};
