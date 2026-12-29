"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { journalPath } from "@/lib/journal-pages";
import { lastSquare, SERIES_BOOKS_MAX } from "@/server/series/series.rules";
import { addSeries, editSeries } from "@/server/series/series.controller";
import type { SaveSeriesResult, SquareChoice, TrackedSeries } from "@/types/series.type";
import { LibraryBig, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useId, useRef, useState, useTransition } from "react";
import { ChooseBooksDialog } from "./ChooseBooksDialog";

// The number typed so far, or 0 when there's none that can be used.
const countOf = (typed = "") => {
  const count = /^\d{1,3}$/.test(typed.trim()) ? Number(typed) : 0;
  return count <= SERIES_BOOKS_MAX ? count : 0;
};

// Adds a series to the year's tracker, its books chosen in a second dialog over
// this one, or changes the name and number of the one given.
export const SeriesDialog = ({
  year,
  page,
  series,
  onClose,
  onRemove,
  finalFocus,
}: Readonly<{
  year: number;
  page: number;
  series?: TrackedSeries;
  onClose: () => void;
  onRemove: (series: TrackedSeries) => void;
  finalFocus: () => HTMLElement | true;
}>) => {
  const id = useId();
  const router = useRouter();
  const [problem, setProblem] = useState<SaveSeriesResult>({});
  const [isSaving, startSaving] = useTransition();
  const [chosen, setChosen] = useState<SquareChoice[]>([]);
  // The number typed when the second dialog was opened, while it's open.
  const [choosingFor, setChoosingFor] = useState<number>();
  const count = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const errorOf = (field: SaveSeriesResult["field"]) => (problem.field === field ? problem.error : undefined);

  const takeBooks = async (choices: SquareChoice[]) => {
    setChosen(choices);
    setChoosingFor(undefined);
    // More books than the number typed: the number follows. With none typed, it's
    // left empty, which means as many as were chosen.
    if (choosingFor && count.current && lastSquare(choices) > choosingFor) count.current.value = String(lastSquare(choices));
    return undefined;
  };

  // Not a form action: React resets those, which would lose what was typed when
  // the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const typed = Object.fromEntries(new FormData(form));
    startSaving(async () => {
      const result = series ? await editSeries(series.id, typed) : await addSeries(year, { ...typed, books: chosen });
      if (result.error) {
        setProblem(result);
        if (result.field) form.querySelector<HTMLInputElement>(`[name=${result.field}]`)?.focus();
        return;
      }
      onClose();
      toast.add({ description: series ? "Your series is saved." : "Your series is added." });
      // It can be on another page, once this one is full.
      if (result.page && result.page !== page) router.push(journalPath(year, "series", result.page), { scroll: false });
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={series ? "Edit series" : "Add a series"}
      description={`It's only on your ${year} tracker.`}
      confirmText={series ? "Save" : "Add"}
      formId={`${id}-form`}
      btnDisabled={isSaving}
      finalFocus={finalFocus}
    >
      <form id={`${id}-form`} onSubmit={handleSubmit} noValidate aria-busy={isSaving}>
        <FieldGroup>
          <TextField id={`${id}-name`} name='name' label='Name' required autoComplete='off' defaultValue={series?.name} error={errorOf("name")} />
          {!series && (
            <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
              <Button
                ref={chooseButton}
                type='button'
                variant='outline'
                onClick={() => setChoosingFor(countOf(count.current?.value))}
              >
                <LibraryBig size={16} aria-hidden />
                {chosen.length > 0 ? "Change books" : "Choose books"}
              </Button>
              <p role='status' className='text-sm text-muted-foreground'>
                {chosen.length > 0 && `${chosen.length} ${chosen.length === 1 ? "book" : "books"} chosen`}
              </p>
            </div>
          )}
          <TextField
            id={`${id}-count`}
            name='bookCount'
            ref={count}
            label='Number of books'
            info={
              series
                ? "Count the ones you don’t have too. Each gets a square."
                : "Optional. Count the ones you don’t have too, and each gets an empty square."
            }
            required={Boolean(series)}
            inputMode='numeric'
            autoComplete='off'
            defaultValue={series && String(series.bookCount)}
            error={errorOf("bookCount")}
          />
          {problem.error && !problem.field && (
            <p role='alert' className='text-sm text-destructive'>{problem.error}</p>
          )}
          {series && (
            <Button type='button' variant='destructive' className='self-start' onClick={() => onRemove(series)}>
              <Trash2 size={16} aria-hidden />
              Remove series
            </Button>
          )}
        </FieldGroup>
      </form>
      {/* Outside the form, which would get its submit too. */}
      {choosingFor !== undefined && (
        <ChooseBooksDialog
          heading='Choose books'
          bookCount={choosingFor}
          chosen={chosen}
          confirmText='Done'
          onConfirm={takeBooks}
          onClose={() => setChoosingFor(undefined)}
          finalFocus={() => chooseButton.current ?? true}
        />
      )}
    </BookDialog>
  );
};
