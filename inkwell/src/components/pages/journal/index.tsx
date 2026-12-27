import { nearbyPages } from "@/lib/journal-pages";
import { TBR_VIEWS } from "@/lib/tbr-views";
import type { JournalPage } from "@/types/journal.type";
import type { TbrYears } from "@/types/tbr.type";
import { Contents } from "./Contents";
import { OpenedNotebook } from "./OpenedNotebook";
import { TbrTracker } from "./tbr/TbrTracker";

// What's written on a page.
const PageContent = ({
  year,
  pages,
  page,
  tbr,
}: Readonly<{ year: number; pages: JournalPage[]; page: JournalPage; tbr?: TbrYears }>) => {
  if (!page.section) return <Contents pages={pages} />;
  if (page.section.slug === "tbr" && tbr) {
    const view = TBR_VIEWS[page.number - 1];
    return <TbrTracker year={year} tbr={tbr[view]} isAll={view === "ALL"} />;
  }
  return <p className='text-center'>This page is still to be written.</p>;
};

// A year's notebook, open on a page, with what's on that page and on those
// nearby. The contents always come too: they set the notebook's height.
export const Journal = ({
  year,
  pages,
  path,
  coverMessage,
  tbr,
}: Readonly<{
  year: number;
  pages: JournalPage[];
  path: string;
  coverMessage?: string | null;
  tbr?: TbrYears;
}>) => {
  const nearby = nearbyPages(pages, path);
  const inside = pages.filter((page) => !page.isCover && (!page.section || nearby.includes(page)));
  const contents = Object.fromEntries(
    inside.map((page) => [page.path, <PageContent key={page.path} year={year} pages={pages} page={page} tbr={tbr} />]),
  );
  return <OpenedNotebook notebook={{ year, pages, path, contents, coverMessage }} />;
};
