"use client";

import { localToday } from "@/components/common/date-input";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { useBooksContext } from "@/components/pages/context";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ReadingStatus } from "@/generated/prisma/enums";
import { loadLogBooks } from "@/server/journal/journal.controller";
import { changeBookStatus } from "@/server/library/library.controller";
import type { LogBook } from "@/types/journal.type";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

// Mounted each time the dialog opens, so the TBR is always the current one.
function TbrBooks({ onChosen }: Readonly<{ onChosen: (bookId: string) => void }>) {
  const router = useRouter();
  const { refresh } = useBooksContext();
  const [books, setBooks] = useState<LogBook[]>();
  const [error, setError] = useState<string>();
  const [isMoving, startMoving] = useTransition();

  useEffect(() => {
    let closed = false;
    const load = async () => {
      // The streak log's books for today, which have the whole TBR.
      const result = await loadLogBooks(localToday()).catch(() => ({ books: undefined, error: undefined }));
      if (closed) return;
      if (result.books) setBooks(result.books.filter(({ status }) => status === ReadingStatus.TO_READ));
      else setError(result.error ?? "Your TBR couldn't be loaded. Close this and try again.");
    };
    load();
    return () => {
      closed = true;
    };
  }, []);

  const choose = (book: LogBook) => {
    // Ignored rather than disabled while moving, which would drop the focus.
    if (isMoving) return;
    setError(undefined);
    startMoving(async () => {
      // With no start date: the first "I read today" sets it.
      const result = await changeBookStatus(book.id, ReadingStatus.READING).catch(() => ({
        error: "The book couldn't be moved. Try again.",
      }));
      if (result.error) {
        setError(result.error);
        return;
      }
      onChosen(book.id);
      router.refresh();
      // The shelves are kept in the app-wide context.
      refresh();
      toast.add({ description: `${book.title} moved to Reading.` });
    });
  };

  return (
    <div aria-busy={isMoving} className='flex min-w-0 flex-col gap-3'>
      {error && (
        <p role='alert' className='text-destructive'>
          {error}
        </p>
      )}
      {!books && !error && (
        <p role='status' className='text-muted-foreground'>
          Loading your TBR...
        </p>
      )}
      {books?.length === 0 && (
        <p className='py-4 text-muted-foreground'>
          Your TBR is empty.{" "}
          <Link href='/books/new' className='rounded-sm underline underline-offset-4 hover:text-foreground focus-ring'>
            Add a book to it
          </Link>
          .
        </p>
      )}
      {books && books.length > 0 && (
        <BookSearch books={books}>
          {(book) => (
            <li key={book.id}>
              <button
                type='button'
                onClick={() => choose(book)}
                className='flex w-full cursor-pointer items-center gap-3 rounded-md p-2 text-left hover:bg-muted focus-ring focus-visible:ring-inset'
              >
                <BookLabel book={book} />
              </button>
            </li>
          )}
        </BookSearch>
      )}
    </div>
  );
}

// The TBR, to pick the next book from: choosing one moves it to Reading and
// closes the dialog.
export const TbrDialog = ({
  open,
  onOpenChange,
  onChosen,
}: Readonly<{ open: boolean; onOpenChange: (open: boolean) => void; onChosen: (bookId: string) => void }>) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-lg'>
      <DialogHeader>
        <DialogTitle>What are you reading next?</DialogTitle>
        <DialogDescription>Pick a book from your TBR to move it to Reading.</DialogDescription>
      </DialogHeader>
      <TbrBooks
        onChosen={(bookId) => {
          onOpenChange(false);
          onChosen(bookId);
        }}
      />
    </DialogContent>
  </Dialog>
);
