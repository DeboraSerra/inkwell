"use client";

import { toast } from "@/components/ui/toast";
import { journalPath } from "@/lib/journal-pages";
import { chooseSeriesBooks } from "@/server/series/series.controller";
import type { SquareChoice, TrackedSeries } from "@/types/series.type";
import { useRouter } from "next/navigation";
import { ChooseBooksDialog } from "./ChooseBooksDialog";

// Changes the books of a series on the tracker, and saves them.
export const SeriesBooksDialog = ({
  year,
  page,
  series,
  onClose,
  finalFocus,
}: Readonly<{
  year: number;
  page: number;
  series: TrackedSeries;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) => {
  const router = useRouter();
  const save = async (choices: SquareChoice[]) => {
    const result = await chooseSeriesBooks(series.id, choices).catch(() => ({ error: "The books couldn't be saved. Try again.", page: undefined }));
    if (result.error) return result.error;
    onClose();
    toast.add({ description: "Your books are saved." });
    if (result.page && result.page !== page) router.push(journalPath(year, "series", result.page), { scroll: false });
  };

  return (
    <ChooseBooksDialog
      heading={`Books of ${series.name}`}
      bookCount={series.bookCount}
      chosen={series.books.map(({ square, id }) => ({ square, bookId: id }))}
      known={series.books}
      confirmText='Save'
      onConfirm={save}
      onClose={onClose}
      finalFocus={finalFocus}
    />
  );
};
