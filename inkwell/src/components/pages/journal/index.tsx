import type { JournalPage, OpenedPage } from "@/types/journal.type";
import { Contents } from "./Contents";
import { PageLinks } from "./PageLinks";
import { Paper } from "./Paper";

// A page of a year's notebook, with the links to the ones beside it.
export const Journal = ({
  year,
  pages,
  opened,
}: Readonly<{ year: number; pages: JournalPage[]; opened: OpenedPage }>) => {
  const { page, previous, next } = opened;
  return (
    <div className='mx-auto flex min-h-full max-w-2xl flex-col gap-2'>
      <Paper
        title={page.section ? page.title : `Reading journal ${year}`}
        className='min-h-0 grow'
      >
        {page.section ? (
          <p className='text-center'>This page is still to be written.</p>
        ) : (
          <Contents pages={pages} />
        )}
      </Paper>
      <PageLinks previous={previous} next={next} />
    </div>
  );
};
