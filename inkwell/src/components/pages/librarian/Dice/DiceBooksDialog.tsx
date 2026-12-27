"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { Checkbox } from "@/components/ui/checkbox";
import { loadDiceBooks } from "@/server/librarian/librarian.controller";
import { MAX_DICE_BOOKS } from "@/server/librarian/librarian.rules";
import type { ListedBook } from "@/types/books.type";
import { type SubmitEvent, useEffect, useId, useState } from "react";

function BookRow({
  book,
  checked,
  disabled,
  onCheckedChange,
}: Readonly<{
  book: ListedBook;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}>) {
  const id = useId();
  return (
    <li className='flex items-center gap-3 rounded-md px-2 hover:bg-muted has-data-disabled:opacity-50'>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <label
        htmlFor={id}
        className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'
      >
        <BookLabel book={book} />
      </label>
    </li>
  );
}

// Mounted each time the dialog opens, so the TBR is always the current one.
function DiceBooksForm({
  id,
  chosen,
  onChoose,
}: Readonly<{
  id: string;
  chosen: ListedBook[];
  onChoose: (books: ListedBook[]) => void;
}>) {
  const [books, setBooks] = useState<ListedBook[]>();
  // In the order they were ticked, which is their number on the die.
  const [ticked, setTicked] = useState(() => chosen.map((book) => book.id));
  const [error, setError] = useState<string>();

  useEffect(() => {
    let closed = false;
    const load = async () => {
      const result = await loadDiceBooks().catch(() => ({
        books: undefined,
        error: undefined,
      }));
      if (closed) return;
      const loaded = result.books;
      if (!loaded) {
        setError(
          result.error ??
            "Your TBR couldn't be loaded. Close this and try again.",
        );
        return;
      }
      setBooks(loaded);
      // A book can have left the TBR since it was chosen.
      setTicked((current) =>
        current.filter((bookId) => loaded.some((book) => book.id === bookId)),
      );
    };
    load();
    return () => {
      closed = true;
    };
  }, []);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (books)
      onChoose(
        ticked.flatMap(
          (bookId) => books.find((book) => book.id === bookId) ?? [],
        ),
      );
  };

  const isFull = ticked.length >= MAX_DICE_BOOKS;
  return (
    <form
      id={id}
      onSubmit={handleSubmit}
      className='flex min-w-0 flex-col gap-3'
    >
      {!books && !error && (
        <p role='status' className='text-muted-foreground'>
          Loading your TBR...
        </p>
      )}
      {books && (
        <>
          <p role='status' className='text-sm text-muted-foreground'>
            {ticked.length} of {MAX_DICE_BOOKS} chosen.
          </p>
          <BookSearch books={books}>
            {(book) => {
              const checked = ticked.includes(book.id);
              return (
                <BookRow
                  key={book.id}
                  book={book}
                  checked={checked}
                  disabled={isFull && !checked}
                  onCheckedChange={(next) =>
                    setTicked(
                      next
                        ? [...ticked, book.id]
                        : ticked.filter((bookId) => bookId !== book.id),
                    )
                  }
                />
              );
            }}
          </BookSearch>
        </>
      )}
      {error && (
        <p role='alert' className='text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}

// The TBR, to choose the books that go on the die.
export function DiceBooksDialog({
  open,
  onClose,
  chosen,
  onChoose,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  chosen: ListedBook[];
  onChoose: (books: ListedBook[]) => void;
}>) {
  const formId = useId();
  return (
    <BookDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      heading='Which books are you rolling for?'
      confirmText='Put them on the die'
      formId={formId}
    >
      <DiceBooksForm
        id={formId}
        chosen={chosen}
        onChoose={(books) => {
          onChoose(books);
          onClose();
        }}
      />
    </BookDialog>
  );
}
