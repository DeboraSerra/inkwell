"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useDragOrder } from "@/hooks/use-drag-order";
import { useSteadyScroll } from "@/hooks/use-steady-scroll";
import { addToSquares, closeGaps, moveToSquare } from "@/lib/series-squares";
import { loadSeriesLibrary } from "@/server/series/series.controller";
import { lastSquare, SERIES_BOOKS_MAX } from "@/server/series/series.rules";
import type { ListedBook } from "@/types/books.type";
import type { SquareChoice } from "@/types/series.type";
import { cn } from "cn";
import { GripVertical, X } from "lucide-react";
import { type SubmitEvent, useEffect, useId, useRef, useState, useTransition } from "react";

// The chosen books in their squares, dragged into order, with the empty squares
// among them. It scrolls by itself, so a long series doesn't push the library away.
function ChosenBooks({
  choices,
  squares,
  titles,
  onMove,
  onRemove,
}: Readonly<{
  choices: SquareChoice[];
  squares: number;
  titles: ReadonlyMap<string, string>;
  onMove: (bookId: string, square: number) => void;
  onRemove: (bookId: string) => void;
}>) {
  const hintId = useId();
  const [moved, setMoved] = useState("");
  const { list, dragged, handleOf } = useDragOrder((bookId, square) => {
    onMove(bookId, square);
    setMoved(`${titles.get(bookId) ?? ""}: square ${square} of ${squares}`);
  });
  const inSquare = new Map(choices.map(({ square, bookId }) => [square, bookId]));
  return (
    <>
      <p id={hintId} className='text-xs text-muted-foreground'>
        Drag the books into order, or use the up and down arrows on a handle.
      </p>
      <ol
        ref={list}
        aria-label='Chosen books'
        className='relative flex max-h-64 flex-col overflow-y-auto overscroll-contain rounded-lg border'
      >
        {Array.from({ length: squares }, (_, index) => {
          const square = index + 1;
          const bookId = inSquare.get(square);
          const number = <span className='w-6 shrink-0 text-right text-xs text-muted-foreground tabular-nums'>{square}</span>;
          if (!bookId) {
            return (
              <li key={`empty-${square}`} className='flex shrink-0 items-center gap-2 py-1 pr-1 pl-9 text-muted-foreground'>
                {number}
                <span className='text-xs'>Empty</span>
              </li>
            );
          }
          const title = titles.get(bookId) ?? "";
          return (
            <li
              key={bookId}
              data-drag-id={bookId}
              className={cn(
                "flex shrink-0 items-center gap-2 px-1 py-0.5",
                dragged === bookId && "relative z-10 rounded-md bg-muted shadow-md",
              )}
            >
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label={`Move ${title}`}
                aria-describedby={hintId}
                // Or a finger on it would scroll the list.
                className={cn("touch-none", dragged === bookId ? "cursor-grabbing" : "cursor-grab")}
                {...handleOf(bookId)}
              >
                <GripVertical size={16} aria-hidden />
              </Button>
              {number}
              <span className='line-clamp-2 min-w-0 grow wrap-anywhere'>{title}</span>
              <Button type='button' variant='ghost' size='icon-sm' aria-label={`Take out ${title}`} onClick={() => onRemove(bookId)}>
                <X size={16} aria-hidden />
              </Button>
            </li>
          );
        })}
      </ol>
      <p role='status' className='sr-only'>
        {moved}
      </p>
    </>
  );
}

function LibraryRow({
  book,
  isChosen,
  isDisabled,
  onChange,
}: Readonly<{ book: ListedBook; isChosen: boolean; isDisabled: boolean; onChange: (isChosen: boolean, row: HTMLElement | null) => void }>) {
  const id = useId();
  const row = useRef<HTMLLIElement>(null);
  return (
    <li ref={row} className='flex items-center gap-3 rounded-md px-2 hover:bg-muted has-data-disabled:opacity-50'>
      <Checkbox id={id} checked={isChosen} disabled={isDisabled} onCheckedChange={(checked) => onChange(checked, row.current)} />
      <label htmlFor={id} className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'>
        <BookLabel book={book} />
      </label>
    </li>
  );
}

// Chooses library books for a series' squares (11d2), of one on the tracker or one
// being added. Ticked ones fill the empty squares in that order, and one more than
// there are adds a square. With no number of books yet (0), there are as many
// squares as books. `onConfirm` says what went wrong, if anything did.
export const ChooseBooksDialog = ({
  heading,
  bookCount,
  chosen: initial,
  known = [],
  confirmText,
  onConfirm,
  onClose,
  finalFocus,
}: Readonly<{
  heading: string;
  bookCount: number;
  chosen: SquareChoice[];
  // The titles to show until the library loads.
  known?: readonly { id: string; title: string }[];
  confirmText: string;
  onConfirm: (choices: SquareChoice[]) => Promise<string | undefined>;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) => {
  const formId = useId();
  const [library, setLibrary] = useState<ListedBook[]>();
  const [choices, setChoices] = useState(initial);
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();
  const holdStill = useSteadyScroll("[data-slot=dialog-content]");

  useEffect(() => {
    let isClosed = false;
    const load = async () => {
      const result = await loadSeriesLibrary().catch(() => ({ books: undefined, error: undefined }));
      if (isClosed) return;
      if (result.books) setLibrary(result.books);
      else setError(result.error ?? "Your library couldn't be loaded. Close this and try again.");
    };
    load();
    return () => {
      isClosed = true;
    };
  }, []);

  const titles = new Map([...known, ...(library ?? [])].map(({ id, title }) => [id, title]));
  const chosen = new Set(choices.map(({ bookId }) => bookId));
  const squares = Math.max(bookCount, lastSquare(choices));
  const isFull = choices.length >= SERIES_BOOKS_MAX;
  const takeOut = (bookId: string) => {
    const left = choices.filter((choice) => choice.bookId !== bookId);
    // Without a number, an empty square would be a book the reader never counted.
    setChoices(bookCount ? left : closeGaps(left));
  };
  const summary = bookCount
    ? `${choices.length} of ${squares} squares have a book.`
    : `${choices.length} ${choices.length === 1 ? "book" : "books"} chosen.`;

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    startSaving(async () => setError(await onConfirm(choices)));
  };

  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={heading}
      description='Each takes the next empty square. Books you don’t have yet can be on your wishlist.'
      confirmText={confirmText}
      formId={formId}
      btnDisabled={isSaving || !library}
      finalFocus={finalFocus}
    >
      <form id={formId} onSubmit={handleSubmit} noValidate aria-busy={isSaving} className='flex min-w-0 flex-col gap-3 [overflow-anchor:none]'>
        <p role='status' className='text-sm text-muted-foreground'>
          {library || error ? summary : "Loading your library..."}
        </p>
        {choices.length > 0 && (
          <ChosenBooks
            choices={choices}
            squares={squares}
            titles={titles}
            // From the latest: a fast drag can move twice between renders.
            onMove={(bookId, to) => setChoices((now) => moveToSquare(now, bookId, to))}
            onRemove={takeOut}
          />
        )}
        {error && (
          <p role='alert' className='text-destructive'>
            {error}
          </p>
        )}
        {library && (
          <BookSearch books={library}>
            {(book) => (
              <LibraryRow
                key={book.id}
                book={book}
                isChosen={chosen.has(book.id)}
                isDisabled={isFull && !chosen.has(book.id)}
                onChange={(isChosen, row) => {
                  if (row) holdStill(row);
                  if (isChosen) setChoices(addToSquares(choices, book.id));
                  else takeOut(book.id);
                }}
              />
            )}
          </BookSearch>
        )}
      </form>
    </BookDialog>
  );
};
