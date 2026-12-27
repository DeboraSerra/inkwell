"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { useBooksContext } from "@/components/pages/context";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";
import { loadLogBooks, saveLogDay } from "@/server/journal/journal.controller";
import { LIST_NAMES } from "@/server/library/status.rules";
import type { LogBook } from "@/types/journal.type";
import { useRouter } from "next/navigation";
import { type SubmitEvent, type TransitionStartFunction, useEffect, useId, useState, useTransition } from "react";

function BookRow({
  book,
  checked,
  onCheckedChange,
}: Readonly<{ book: LogBook; checked: boolean; onCheckedChange: (checked: boolean) => void }>) {
  const id = useId();
  return (
    <li className='flex items-center gap-3 rounded-md px-2 hover:bg-muted'>
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <label htmlFor={id} className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'>
        <BookLabel book={book} />
        <span className='shrink-0 text-xs text-muted-foreground'>{LIST_NAMES[book.status]}</span>
      </label>
    </li>
  );
}

// Mounted each time the dialog opens, so it starts again with that day's books.
function LogBookForm({
  id,
  day,
  isSaving,
  startSaving,
  onClose,
}: Readonly<{
  id: string;
  day: string;
  isSaving: boolean;
  startSaving: TransitionStartFunction;
  onClose: () => void;
}>) {
  const router = useRouter();
  const { refresh } = useBooksContext();
  const [books, setBooks] = useState<LogBook[]>();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string>();

  useEffect(() => {
    let closed = false;
    const load = async () => {
      const result = await loadLogBooks(day).catch(() => ({ books: undefined, error: undefined }));
      if (closed) return;
      if (result.books) {
        setBooks(result.books);
        setTicked(new Set(result.books.filter(({ logged }) => logged).map((book) => book.id)));
      } else setError(result.error ?? "Your books couldn't be loaded. Close this and try again.");
    };
    load();
    return () => {
      closed = true;
    };
  }, [day]);

  const tick = (bookId: string, checked: boolean) => {
    const next = new Set(ticked);
    if (checked) next.add(bookId);
    else next.delete(bookId);
    setTicked(next);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (!books || isSaving) return;
    const added = books.filter((book) => ticked.has(book.id) && !book.logged).map((book) => book.id);
    const removed = books.filter((book) => !ticked.has(book.id) && book.logged).map((book) => book.id);
    if (added.length + removed.length === 0) {
      onClose();
      return;
    }
    setError(undefined);
    startSaving(async () => {
      const { error: problem, moved } = await saveLogDay(day, { added, removed });
      if (problem) {
        setError(problem);
        return;
      }
      onClose();
      router.refresh();
      // The shelves are kept in the app-wide context, and a book changed list.
      if (moved) refresh();
      toast.add({ description: "Streak log saved." });
    });
  };

  return (
    <form id={id} onSubmit={handleSubmit} aria-busy={isSaving} className='flex min-w-0 flex-col gap-3'>
      {!books && !error && (
        <p role='status' className='text-muted-foreground'>
          Loading your books...
        </p>
      )}
      {books?.length === 0 && <p className='py-4 text-muted-foreground'>No books to log on this day.</p>}
      {books && books.length > 0 && (
        // The order stays as loaded, so a book doesn't jump when it's ticked.
        <BookSearch books={books}>
          {(book) => (
            <BookRow
              key={book.id}
              book={book}
              checked={ticked.has(book.id)}
              onCheckedChange={(checked) => tick(book.id, checked)}
            />
          )}
        </BookSearch>
      )}
      {error && (
        <p role='alert' className='text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}

// The books read on the day picked in the streak log, to add to or remove from.
export function LogBookDialog({
  day,
  dayLabel,
  open,
  onClose,
  finalFocus,
}: Readonly<{
  day: string;
  dayLabel: string;
  open: boolean;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) {
  const formId = useId();
  const [isSaving, startSaving] = useTransition();
  return (
    <BookDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      heading='What did you read?'
      description={
        <>
          {dayLabel}. A TBR book moves to Reading, started on this day. Finished books are here up to the day you
          finished them. Unticking a book also removes its progress from
          this day.
        </>
      }
      confirmText={isSaving ? "Saving..." : "Save"}
      formId={formId}
      finalFocus={finalFocus}
    >
      <LogBookForm id={formId} day={day} isSaving={isSaving} startSaving={startSaving} onClose={onClose} />
    </BookDialog>
  );
}
