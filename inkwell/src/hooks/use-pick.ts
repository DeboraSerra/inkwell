"use client";

import { useBooksContext } from "@/hooks/use-books-context";
import { ReadingStatus } from "@/generated/prisma/enums";
import { changeBookStatus } from "@/server/library/library.controller";
import type { FittingSquare } from "@/types/challenges.type";
import type { LibrarianQuestion, PickBookResult, PickedBook } from "@/types/librarian.type";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

// A way to pick a book, and what became of it. The books picked are only
// remembered while the page is open, so "Pick another" doesn't repeat them.
// `onReading` hears of a book leaving the TBR.
export function usePick(onReading?: (book: PickedBook) => void) {
  const router = useRouter();
  const { refresh } = useBooksContext();
  const [book, setBook] = useState<PickedBook>();
  const [missed, setMissed] = useState<LibrarianQuestion[]>([]);
  const [fits, setFits] = useState<FittingSquare[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [startedOver, setStartedOver] = useState(false);
  const [reading, setReading] = useState<PickedBook>();
  const [error, setError] = useState<string>();
  const [isBusy, startWork] = useTransition();

  const pick = (request: (picked: string[]) => Promise<PickBookResult>) => {
    // Ignored rather than disabled while working, which would drop the focus.
    if (isBusy) return;
    startWork(async () => {
      const result: PickBookResult = await request(picked).catch(() => ({
        error: "No book could be picked. Try again.",
      }));
      setError(result.error);
      if (result.error) return;
      const { book: next, startedOver: again = false } = result;
      setReading(undefined);
      setBook(next);
      setMissed(result.missed ?? []);
      setFits(result.fits ?? []);
      setStartedOver(again);
      if (next) setPicked(again ? [next.id] : [...picked, next.id]);
      // The TBR was emptied somewhere else.
      else router.refresh();
    });
  };

  const startReading = (chosen: PickedBook) => {
    if (isBusy) return;
    startWork(async () => {
      // With no start date: the first "I read today" sets it.
      const result = await changeBookStatus(
        chosen.id,
        ReadingStatus.READING,
      ).catch(() => ({
        error: "The book couldn't be moved. Try again.",
      }));
      setError(result.error);
      if (result.error) return;
      clear();
      setReading(chosen);
      onReading?.(chosen);
      router.refresh();
      // The shelves are kept in the app-wide context.
      refresh();
    });
  };

  // Back to nothing picked, still knowing which books were.
  const clear = () => {
    setBook(undefined);
    setMissed([]);
    setFits([]);
    setStartedOver(false);
    setReading(undefined);
    setError(undefined);
  };

  return { book, missed, fits, startedOver, reading, error, isBusy, pick, startReading, clear };
}
