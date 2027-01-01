"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { FieldError } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { keptSentence, repeatedSentence } from "@/lib/merge-outcome";
import { mergeBooks, previewMerge } from "@/server/library/merge.controller";
import { loadSeriesLibrary } from "@/server/series/series.controller";
import type { ListedBook } from "@/types/books.type";
import type { MergeDetail, MergePreview, MergeSide } from "@/types/library.type";
import { type SubmitEvent, useEffect, useId, useState, useTransition } from "react";
import { MergeChoiceFields } from "./MergeChoiceFields";

const FAILED = "Something went wrong. Try again.";

// The library but this book, to choose the one that's the same.
function ChooseStep({
  userBookId,
  onClose,
  onChosen,
}: Readonly<{ userBookId: string; onClose: () => void; onChosen: (otherId: string, preview: MergePreview) => void }>) {
  const uid = useId();
  const [library, setLibrary] = useState<ListedBook[]>();
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState<string>();
  const [isLoading, startLoading] = useTransition();

  useEffect(() => {
    let isClosed = false;
    const load = async () => {
      const { books } = await loadSeriesLibrary().catch(() => ({ books: undefined }));
      if (isClosed) return;
      if (books) setLibrary(books.filter(({ id }) => id !== userBookId));
      else setError("Your library couldn't be loaded. Close this and try again.");
    };
    load();
    return () => {
      isClosed = true;
    };
  }, [userBookId]);

  const compare = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!chosen || isLoading) return;
    startLoading(async () => {
      const result = await previewMerge(userBookId, chosen).catch(() => ({ preview: undefined, error: FAILED }));
      if (result.preview) onChosen(chosen, result.preview);
      else setError(result.error);
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      heading='Merge with another book'
      description='Choose the same book from your library, such as its translation. You’ll see both before anything changes.'
      formId={`${uid}-form`}
      confirmText={isLoading ? "Comparing…" : "Compare"}
      btnDisabled={!chosen || isLoading}
    >
      <form id={`${uid}-form`} onSubmit={compare} className='flex min-w-0 flex-col gap-3'>
        {!library && !error && (
          <p role='status' className='text-sm text-muted-foreground'>
            Loading your library...
          </p>
        )}
        <FieldError>{error}</FieldError>
        {library && (
          <RadioGroup aria-label='The book to merge with' value={chosen} onValueChange={(value) => setChosen(String(value))}>
            <BookSearch books={library}>
              {(book) => (
                <li key={book.id} className='flex items-center gap-3 rounded-md px-2 hover:bg-muted'>
                  <RadioGroupItem id={`${uid}-${book.id}`} value={book.id} />
                  <label htmlFor={`${uid}-${book.id}`} className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'>
                    <BookLabel book={book} />
                  </label>
                </li>
              )}
            </BookSearch>
          </RadioGroup>
        )}
      </form>
    </BookDialog>
  );
}

// Both side by side, the reader choosing whose details stay. It's an alert, since a merge
// can't be undone.
function ReviewStep({
  userBookId,
  otherId,
  preview,
  onClose,
  onMerged,
}: Readonly<{ userBookId: string; otherId: string; preview: MergePreview; onClose: () => void; onMerged: () => void }>) {
  const formId = useId();
  const [main, setMain] = useState<MergeSide>("this");
  // Only what was chosen: the rest follows the main edition.
  const [picked, setPicked] = useState<Partial<Record<MergeDetail, MergeSide>>>({});
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();
  const sideOf = (detail: MergeDetail) => picked[detail] ?? main;

  const merge = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const details = {
      coverUrl: sideOf("coverUrl"),
      authors: sideOf("authors"),
      pageCount: sideOf("pageCount"),
      audioMinutes: sideOf("audioMinutes"),
      genre: sideOf("genre"),
      trope: sideOf("trope"),
      tags: sideOf("tags"),
    };
    startSaving(async () => {
      const result = await mergeBooks(userBookId, otherId, { main, details }).catch(() => ({ error: FAILED }));
      if (result.error) setError(result.error);
      else onMerged();
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      heading='Merge these two books?'
      description='They become one book with both editions, and the reads and days read of both. This can’t be undone.'
      formId={formId}
      confirmText={isSaving ? "Merging…" : "Merge"}
      btnVariant='destructive'
      btnDisabled={isSaving}
    >
      <form id={formId} onSubmit={merge} className='flex min-w-0 flex-col gap-3'>
        <MergeChoiceFields
          preview={preview}
          main={main}
          sideOf={sideOf}
          onMain={setMain}
          onDetail={(detail, side) => setPicked((now) => ({ ...now, [detail]: side }))}
        />
        <p className='border-t pt-3 text-sm text-muted-foreground'>
          {`The merged book: ${keptSentence(preview)}`}
          {preview.joinsReads && " The reads still going in both become one."}
          {repeatedSentence(preview.repeated)}
        </p>
        <FieldError>{error}</FieldError>
      </form>
    </BookDialog>
  );
}

// Makes one book of this one and another in the library (F19). Shown while it's mounted.
export function MergeDialog({
  userBookId,
  onClose,
  onMerged,
}: Readonly<{ userBookId: string; onClose: () => void; onMerged: () => void }>) {
  const [chosen, setChosen] = useState<{ otherId: string; preview: MergePreview } | null>(null);
  return chosen ? (
    <ReviewStep userBookId={userBookId} {...chosen} onClose={onClose} onMerged={onMerged} />
  ) : (
    <ChooseStep userBookId={userBookId} onClose={onClose} onChosen={(otherId, preview) => setChosen({ otherId, preview })} />
  );
}
