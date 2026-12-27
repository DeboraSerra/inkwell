import type { JournalPage } from "@/types/journal.type";
import { Contents } from "./Contents";
import { Paper } from "./Paper";

// One page inside a year's notebook, with what's written on it.
export const Page = ({
  pages,
  page,
  isOpened,
  className,
}: Readonly<{
  pages: JournalPage[];
  page: JournalPage;
  isOpened: boolean;
  className?: string;
}>) => (
  <Paper
    title={page.title}
    heading={isOpened ? "h1" : "h2"}
    className={className}
  >
    {page.section ? (
      <p className='text-center'>This page is still to be written.</p>
    ) : (
      <Contents pages={pages} />
    )}
  </Paper>
);
