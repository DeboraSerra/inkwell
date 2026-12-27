import { nearbyPages } from "@/lib/journal-pages";
import type { JournalPage } from "@/types/journal.type";
import { Contents } from "./Contents";
import { OpenedNotebook } from "./OpenedNotebook";

// What's written on a page.
const PageContent = ({ pages, page }: Readonly<{ pages: JournalPage[]; page: JournalPage }>) =>
  page.section ? (
    <p className='text-center'>This page is still to be written.</p>
  ) : (
    <Contents pages={pages} />
  );

// A year's notebook, open on a page, with what's on that page and on those
// nearby. The contents always come too: they set the notebook's height.
export const Journal = ({
  year,
  pages,
  path,
  coverMessage,
}: Readonly<{
  year: number;
  pages: JournalPage[];
  path: string;
  coverMessage?: string | null;
}>) => {
  const nearby = nearbyPages(pages, path);
  const inside = pages.filter((page) => !page.isCover && (!page.section || nearby.includes(page)));
  const contents = Object.fromEntries(
    inside.map((page) => [page.path, <PageContent key={page.path} pages={pages} page={page} />]),
  );
  return <OpenedNotebook notebook={{ year, pages, path, contents, coverMessage }} />;
};
