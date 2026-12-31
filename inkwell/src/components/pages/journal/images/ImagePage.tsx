import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { shownNumber } from "@/lib/journal-pages";
import type { JournalPage } from "@/types/journal.type";
import type { ReactNode } from "react";
import { Cover } from "../Cover";
import { NotebookBoard } from "../NotebookBoard";
import { NotebookPage } from "../NotebookPage";

// A page as the notebook shows it at its biggest with one page, to be drawn as an image.
export const ImagePage = ({
  year,
  page,
  coverMessage = null,
  children,
}: Readonly<{ year: number; page: JournalPage; coverMessage?: string | null; children: ReactNode }>) => {
  const number = shownNumber(page);
  // "Reading mosaic, page 2" already says it.
  const name = number && !page.title.endsWith(`page ${number}`) ? `${page.title}, page ${number}` : page.title;
  return (
    <PageStateProvider state='image'>
      <div className='@container w-xl'>
        {/* With the notebook's cover around the page, as on a phone. */}
        <div data-image={page.path} data-name={name} className='p-2'>
          <div className='relative isolate grid *:col-start-1 *:row-start-1'>
            {/* The shape of a notebook, for pages with little on them. */}
            <div aria-hidden className='invisible aspect-3/4 self-start' />
            {page.isCover ? (
              <div className='-m-2 grid'>
                <Cover year={year} message={coverMessage} formPlace={null} />
              </div>
            ) : (
              <>
                <NotebookBoard />
                <NotebookPage year={year} page={page} isLeft={false} heading='h2'>
                  {children}
                </NotebookPage>
              </>
            )}
          </div>
        </div>
      </div>
    </PageStateProvider>
  );
};
