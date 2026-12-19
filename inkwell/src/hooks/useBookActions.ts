"use client";

// Everything a single book's card can do, so the card needs only the book.
// The book's own page passes what to do after a change (show it again) or a
// removal (go back to the shelf).
import { toast } from "@/components/ui/toast";
import type { BookFormat, ReadingStatus } from "@/generated/prisma/enums";
import { enrichAllLibraryBooks, enrichLibraryBook } from "@/server/enrichment/enrichment.controller";
import { changeBookFormats, changeBookStatus, editBook, moveBookWithDates, removeBook } from "@/server/library/library.controller";
import type { ShelfBook } from "@/types/books.type";
import { LIST_NAMES } from "@/server/library/status.rules";
import { useTransition } from "react";
import { useOptionalShelfSelection } from "../components/pages/books/shelves/BookShelf/ShelfSelection";
import { useBooksContext } from "../components/pages/context";
import type { BookChangeResult } from "@/types/library.type";
import type { BookActionsOptions, ChangedBook } from "@/types/ui.type";

// The reader's calendar day, which a move to DNF records as the day it was
// given up.
const localToday = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const showError = (description: string) =>
  toast.add({ description, type: "error" });

export function useBookActions(book: ShelfBook, { onChanged, onRemoved }: BookActionsOptions = {}) {
  const { filters, refresh } = useBooksContext();
  const deselect = useOptionalShelfSelection()?.deselect ?? (() => undefined);
  // Only this card is busy, so other cards stay usable meanwhile.
  const [busy, startTransition] = useTransition();

  // Reloading the shelf keeps the page full after a book leaves it, and shows a
  // changed book as it now is. A format change can also move a book between
  // Wishlist and TBR.
  // "Moved" only when the book's list changed: on its own page, or on Owned,
  // the shelf showing isn't the book's list.
  const applyChange = (changed: ChangedBook) => {
    refresh();
    onChanged?.();
    if (changed.status !== filters.status) deselect([changed.id]);
    if (changed.status !== book.status) toast.add({ description: `Moved to ${LIST_NAMES[changed.status]}.` });
  };

  const handle = ({ error, book: changed }: BookChangeResult) => {
    if (error) showError(error);
    if (changed) applyChange(changed);
    return changed;
  };

  const move = (status: ReadingStatus) =>
    startTransition(async () => {
      handle(await changeBookStatus(book.id, status, localToday()));
    });

  const setFormats = (formats: BookFormat[]) =>
    startTransition(async () => {
      handle(await changeBookFormats(book.id, formats));
    });

  // The dialogs show their own progress, so these run outside the transition,
  // and resolve true when the dialog can close.
  const moveWithDates = async (status: ReadingStatus, formData: FormData) =>
    handle(await moveBookWithDates(book.id, status, formData)) !== undefined;

  const edit = async (formData: FormData) => {
    const changed = handle(await editBook(book.id, formData));
    if (changed?.status === book.status)
      toast.add({ description: "Changes saved." });
    return changed !== undefined;
  };

  const remove = () =>
    startTransition(async () => {
      const { error } = await removeBook(book.id);
      if (error) {
        showError(error);
        return;
      }
      deselect([book.id]);
      refresh();
      onRemoved?.();
      toast.add({ description: `Removed “${book.title}” from your library.` });
    });

  // A book not enriched yet, sent to the AI because the reader asked (8.2e,
  // 8.2l): this one at once, or `all` the reader's waiting books as a batch.
  const enrich = (all = false) =>
    startTransition(async () => {
      const { error, message } = all ? await enrichAllLibraryBooks() : await enrichLibraryBook(book.id);
      if (error) {
        showError(error);
        return;
      }
      refresh();
      onChanged?.();
      if (message) toast.add({ description: message });
    });

  return { busy, move, setFormats, moveWithDates, edit, remove, enrich };
}
