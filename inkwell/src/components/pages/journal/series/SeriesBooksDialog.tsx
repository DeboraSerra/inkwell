"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { journalPath } from "@/lib/journal-pages";
import { addToSquares, moveToSquare } from "@/lib/series-squares";
import { chooseSeriesBooks, loadSeriesLibrary } from "@/server/series/series.controller";
import { lastSquare, SERIES_BOOKS_MAX } from "@/server/series/series.rules";
import type { ListedBook } from "@/types/books.type";
import type { SquareChoice, TrackedSeries } from "@/types/series.type";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useEffect, useId, useState, useTransition } from "react";

// A chosen book, with its square to change and a button to take it out.
function ChosenBook({
  title,
  square,
  squares,
  onMove,
  onRemove,
}: Readonly<{ title: string; square: number; squares: number; onMove: (square: number) => void; onRemove: () => void }>) {
  const items = Array.from({ length: squares }, (_, index) => ({ label: String(index + 1), value: index + 1 }));
  return (
    <li className='flex items-center gap-2'>
      <Select items={items} value={square} onValueChange={(value) => value && onMove(value)}>
        <SelectTrigger size='sm' aria-label={`Square of ${title}`} className='w-16 shrink-0'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map(({ label, value }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <span className='line-clamp-2 min-w-0 grow wrap-anywhere'>{title}</span>
      <Button type='button' variant='ghost' size='icon-sm' aria-label={`Take out ${title}`} onClick={onRemove}>
        <X size={16} aria-hidden />
      </Button>
    </li>
  );
}

function LibraryRow({
  book,
  isChosen,
  isDisabled,
  onChange,
}: Readonly<{ book: ListedBook; isChosen: boolean; isDisabled: boolean; onChange: (isChosen: boolean) => void }>) {
  const id = useId();
  return (
    <li className='flex items-center gap-3 rounded-md px-2 hover:bg-muted has-data-disabled:opacity-50'>
      <Checkbox id={id} checked={isChosen} disabled={isDisabled} onCheckedChange={onChange} />
      <label htmlFor={id} className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'>
        <BookLabel book={book} />
      </label>
    </li>
  );
}

// Which library books are in a series' squares (11d2). Ticked ones fill the empty
// squares in that order, and one more than there are adds a square.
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
  const formId = useId();
  const router = useRouter();
  const [library, setLibrary] = useState<ListedBook[]>();
  const [choices, setChoices] = useState<SquareChoice[]>(() => series.books.map(({ square, id }) => ({ square, bookId: id })));
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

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

  const titles = new Map([...series.books, ...(library ?? [])].map(({ id, title }) => [id, title]));
  const chosen = new Set(choices.map(({ bookId }) => bookId));
  const squares = Math.max(series.bookCount, lastSquare(choices));
  const isFull = choices.length >= SERIES_BOOKS_MAX;
  const takeOut = (bookId: string) => setChoices(choices.filter((choice) => choice.bookId !== bookId));

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    startSaving(async () => {
      const result = await chooseSeriesBooks(series.id, choices).catch(() => ({ error: "The books couldn't be saved. Try again.", page: undefined }));
      setError(result.error);
      if (result.error) return;
      onClose();
      toast.add({ description: "Your books are saved." });
      if (result.page && result.page !== page) router.push(journalPath(year, "series", result.page), { scroll: false });
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={`Books of ${series.name}`}
      description='Each takes the next empty square. Books you don’t have yet can be on your wishlist.'
      confirmText='Save'
      formId={formId}
      btnDisabled={isSaving || !library}
      finalFocus={finalFocus}
    >
      <form id={formId} onSubmit={handleSubmit} noValidate aria-busy={isSaving} className='flex min-w-0 flex-col gap-3'>
        <p role='status' className='text-sm text-muted-foreground'>
          {library || error ? `${choices.length} of ${squares} squares have a book.` : "Loading your library..."}
        </p>
        {choices.length > 0 && (
          <ol aria-label='Chosen books' className='flex flex-col gap-1'>
            {choices.map(({ square, bookId }) => {
              const title = titles.get(bookId) ?? "";
              return (
                <ChosenBook
                  key={bookId}
                  title={title}
                  square={square}
                  squares={squares}
                  onMove={(to) => setChoices(moveToSquare(choices, bookId, to))}
                  onRemove={() => takeOut(bookId)}
                />
              );
            })}
          </ol>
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
                onChange={(isChosen) => (isChosen ? setChoices(addToSquares(choices, book.id)) : takeOut(book.id))}
              />
            )}
          </BookSearch>
        )}
      </form>
    </BookDialog>
  );
};
