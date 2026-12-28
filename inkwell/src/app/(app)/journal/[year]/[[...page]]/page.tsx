import { Journal } from "@/components/pages/journal";
import { journalPages, journalPath, nearbyPages, openPage, shownSections } from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { getCoverMessage } from "@/server/notebook/notebook.service";
import { seriesPages } from "@/server/series/series.rules";
import { getTrackedSeries } from "@/server/series/series.service";
import { getJournalYears } from "@/server/stats/stats.service";
import { getTbrYears } from "@/server/tbr/tbr.service";
import type { JournalRouteProps } from "@/types/journal.type";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

// What decides how many pages a year has, read once for the page and its title.
const readYear = cache(async (year: string) => {
  const user = await requireUser();
  const known = (await getJournalYears(user.id)).find(
    (option) => String(option) === year,
  );
  return { user, known, series: known ? await getTrackedSeries(user.id, known) : [] };
});

const open = async (params: JournalRouteProps["params"]) => {
  const { year, page = [] } = await params;
  const { user, known, series } = await readYear(year);
  const seriesCount = seriesPages(series).length;
  const pages = journalPages(Number(year), shownSections(), { series: seriesCount });
  return {
    user,
    known,
    series,
    year,
    pages,
    // The page left behind when its only series was removed.
    isPastSeries: page.length === 2 && page[0] === "series" && Number(page[1]) === seriesCount + 1,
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
  const { user, known, series, pages, opened, isPastSeries } = await open(params);
  if (known && isPastSeries) redirect(journalPath(known, "series", seriesPages(series).length));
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
      series={series}
    />
  );
}
