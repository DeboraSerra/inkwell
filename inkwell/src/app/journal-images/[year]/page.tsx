import { readJournal, readSections } from "@/app/(app)/journal/[year]/read-journal";
import { JournalImages } from "@/components/pages/journal";
import { caveat } from "@/config/journal-font";
import type { JournalImagesRouteProps } from "@/types/journal.type";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Journal images · Inkwell",
  description: "The pages of your journal, to save as images.",
  robots: { index: false },
};

// A copy of a year's notebook, outside the app's menus, that "Save as images" opens in a
// frame of one size (F10): its pages are the same from a phone and a laptop.
export default async function JournalImagesRoute({ params }: JournalImagesRouteProps) {
  const { user, today, known, series, graves, pages } = await readJournal((await params).year, false);
  if (!known) notFound();
  const data = await readSections(user.id, known, { series, graves, today }, pages);
  return (
    <div className={caveat.variable}>
      <JournalImages year={known} pages={pages} {...data} />
    </div>
  );
}
