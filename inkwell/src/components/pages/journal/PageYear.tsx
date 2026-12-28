import { cn } from "cn";

// The notebook's year, by hand in the top outer corner of each page, so a past
// one isn't taken for this one. A page that goes on with its section has its
// number there too, which the title says to screen readers. One page alone has its outer side on the right.
export const PageYear = ({
  year,
  isLeft,
  pageNumber,
}: Readonly<{ year: number; isLeft: boolean; pageNumber?: number }>) => (
  <p
    className={cn(
      "absolute top-1 right-2 font-hand text-base leading-6 text-muted-foreground @4xl:right-3 @4xl:text-lg",
      isLeft && "@4xl:right-auto @4xl:left-3",
    )}
  >
    {year}
    {pageNumber && <span aria-hidden> · {pageNumber}</span>}
  </p>
);
