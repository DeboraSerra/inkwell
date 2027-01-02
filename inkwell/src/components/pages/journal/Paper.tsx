import { cn } from "cn";
import { type ReactNode, useId } from "react";
import { PageYear } from "./PageYear";

// A page of the notebook (11a1): dotted paper, written by hand: the font
// is small for its size, so text is text-xl.
// Whatever is inside takes the paper's colors; dialogs and menus it opens are
// outside it, so they keep the app's. Of two pages side by side, the one the
// address opens has the h1. A highlighted title is drawn under like the
// months of the TBR tracker (11c1). A page that goes on with its section has the
// same title, and its number beside the year. `of` is what it's about, when pages side by
// side would have the same name.
export function Paper({
  title,
  of,
  heading: Heading = "h1",
  className,
  year,
  isLeft,
  isHighlighted = false,
  pageNumber,
  children,
}: Readonly<{
  title: string;
  of?: string;
  heading?: "h1" | "h2";
  className?: string;
  year: number;
  isLeft: boolean;
  isHighlighted?: boolean;
  pageNumber?: number;
  children: ReactNode;
}>) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "relative notebook paper page-extra min-h-full rounded-sm px-4 pt-1 pb-5 font-hand text-xl leading-6 shadow-md wrap-anywhere sm:px-12 @4xl:pt-5",
        className,
      )}
    >
      {/* The opened page's title takes the focus after a turn, to be announced.
          On one page it's on the year's line, small enough to fit beside it. */}
      <Heading
        id={headingId}
        tabIndex={Heading === "h1" ? -1 : undefined}
        className={cn(
          "mb-4 text-center font-hand text-[1.75rem] leading-10 @max-xs:text-2xl @max-xs:leading-10 font-bold outline-none @4xl:mb-6 @4xl:text-4xl @4xl:leading-12",
          isHighlighted && "mb-2 @4xl:mb-3",
          // Such as "Romance trope challenge", to stay on one line,
          // and clear of the year on a phone.
          title.length > 20 && "pr-10 text-[1.375rem] leading-10 @max-xs:text-lg @max-xs:leading-10 @4xl:pr-0 @4xl:text-3xl @4xl:leading-12",
        )}
      >
        {isHighlighted ? <span className='highlighter'>{title}</span> : title}
        {of && " "}
        {of && <span className='sr-only'>of {of}</span>}
        {pageNumber && <span className='sr-only'>, page {pageNumber}</span>}
      </Heading>
      <PageYear year={year} isLeft={isLeft} pageNumber={pageNumber} />
      {children}
    </section>
  );
}
