import { Journal } from "@/components/pages/journal";
import { journalPages, nearbyPages, openPage, shownSections } from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { getCoverMessage } from "@/server/notebook/notebook.service";
import { getJournalYears } from "@/server/stats/stats.service";
import { getTbrYears } from "@/server/tbr/tbr.service";
import type { JournalRouteProps } from "@/types/journal.type";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const open = async (params: JournalRouteProps["params"]) => {
  const { year, page = [] } = await params;
  const pages = journalPages(Number(year), shownSections());
  return {
    year,
    pages,
    opened: openPage(pages, ["/journal", year, ...page].join("/")),
  };
};

export async function generateMetadata({
  params,
}: JournalRouteProps): Promise<Metadata> {
  const { year, opened } = await open(params);
  return {
    title: opened
      ? `${opened.page.title} · Journal ${year} · Inkwell`
      : "Journal · Inkwell",
  };
}

export default async function JournalPageRoute({ params }: JournalRouteProps) {
  const [user, { year, pages, opened }] = await Promise.all([
    requireUser(),
    open(params),
  ]);
  const known = (await getJournalYears(user.id)).find(
    (option) => String(option) === year,
  );
  if (!known || !opened) notFound();
  const { path } = opened.page;
  // Only what the pages that come with this one need.
  const nearby = nearbyPages(pages, path);
  const [coverMessage, tbr] = await Promise.all([
    nearby.some(({ isCover }) => isCover) ? getCoverMessage(user.id, known) : undefined,
    nearby.some(({ section }) => section?.slug === "tbr") ? getTbrYears(user.id, known) : undefined,
  ]);
  return (
    <Journal
      year={known}
      pages={pages}
      path={path}
      coverMessage={coverMessage}
      tbr={tbr}
    />
  );
}
