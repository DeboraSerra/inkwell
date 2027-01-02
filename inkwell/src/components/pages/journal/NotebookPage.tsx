import { continuedNumber, reviewOn, shownNumber } from "@/lib/journal-pages";
import type { JournalPage } from "@/types/journal.type";
import { cn } from "cn";
import type { ReactNode } from "react";
import { PageYear } from "./PageYear";
import { Paper } from "./Paper";

// What's written at the top of a page: its own title, unless others have the same one.
const titleOf = (page: JournalPage) => {
  if (reviewOn(page)) return page.section?.pageHeading ?? page.title;
  return continuedNumber(page) ? (page.section?.title ?? page.title) : page.title;
};

// A page of the open notebook, or a blank one when there's none.
export const NotebookPage = ({
  year,
  page,
  isLeft,
  heading,
  children,
}: Readonly<{ year: number; page?: JournalPage; isLeft: boolean; heading: "h1" | "h2"; children?: ReactNode }>) => {
  // On one page the spine is always on the left.
  const corners = cn(
    "min-h-0 min-w-0 rounded-l-none",
    isLeft && "@4xl:rounded-l-sm @4xl:rounded-r-none",
  );
  return (
    <div className='relative grid min-w-0'>
      {page ? (
        <Paper
          title={titleOf(page)}
          of={reviewOn(page)?.title}
          pageNumber={shownNumber(page)}
          heading={heading}
          className={corners}
          year={year}
          isLeft={isLeft}
          isHighlighted={page.section?.isHighlighted}
        >
          {children}
        </Paper>
      ) : (
        <div className={cn("relative notebook paper rounded-sm shadow-md", corners)}>
          <PageYear year={year} isLeft={isLeft} />
        </div>
      )}
      {/* The shade by the spine is the page's own, so it turns and bends with it. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-merino-900/30 to-transparent",
          isLeft && "@4xl:right-0 @4xl:left-auto @4xl:bg-linear-to-l",
        )}
      />
    </div>
  );
};
