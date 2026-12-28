"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { journalPath } from "@/lib/journal-pages";
import { addSeries, editSeries } from "@/server/series/series.controller";
import type { SaveSeriesResult, TrackedSeries } from "@/types/series.type";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useId, useState, useTransition } from "react";

// Adds a series to the year's tracker, or changes the one given.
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
  const errorOf = (field: SaveSeriesResult["field"]) => (problem.field === field ? problem.error : undefined);

  // Not a form action: React resets those, which would lose what was typed when
  // the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const typed = Object.fromEntries(new FormData(form));
    startSaving(async () => {
      const result = series ? await editSeries(series.id, typed) : await addSeries(year, typed);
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
          <TextField
            id={`${id}-count`}
            name='bookCount'
            label='Number of books'
            hint='Count the ones you don’t have too. Each gets a square.'
            required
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
    </BookDialog>
  );
};
