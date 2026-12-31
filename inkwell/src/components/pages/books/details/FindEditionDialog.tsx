"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { IsbnLookupField } from "@/components/common/FormFields/IsbnLookupField";
import { TitleSearchField } from "@/components/common/FormFields/TitleSearchField";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { BookFormat } from "@/generated/prisma/enums";
import { FORMAT_LABELS } from "@/lib/formats";
import { previewEdition, saveEdition } from "@/server/library/editions.controller";
import { LIST_NAMES } from "@/server/library/status.rules";
import type { EditionPreview } from "@/types/books.type";
import type { EditionChange, EditionChoice } from "@/types/library.type";
import { Loader } from "lucide-react";
import { type SubmitEvent, useId, useState, useTransition } from "react";
import { EditionComparison } from "./EditionComparison";
import { EditionFormats } from "./EditionFormats";
import { KeepEditsChoice } from "./KeepEditsChoice";

const plural = (count: number, one: string) => (count === 1 ? `1 ${one}` : `${count} ${one}s`);

// What the reader has once it's saved, in a sentence or two.
function outcome({ merges, status, formats, reads }: EditionPreview) {
  const owned = formats.map((format) => FORMAT_LABELS[format].title).join(", ") || "not owned";
  const kept = `On ${LIST_NAMES[status]}, ${owned}, with ${plural(reads, "read")}.`;
  if (!merges) return `Its list, reads and dates stay: ${kept}`;
  const repeated =
    merges.repeated > 0
      ? ` ${plural(merges.repeated, "read")} ended on the same day in both; you can delete one in “Edit read dates”.`
      : "";
  return `You already have this edition, on ${LIST_NAMES[merges.status]}. The two become one book: ${kept}${repeated}`;
}

// Finds another edition of a book, shows what's different, and replaces the main edition
// with it or keeps both (F8). Shown while it's mounted. `onSaved` gets the id of the
// library entry that has it.
export function FindEditionDialog({
  userBookId,
  onClose,
  onSaved,
}: Readonly<{ userBookId: string; onClose: () => void; onSaved: (userBookId: string) => void }>) {
  const uid = useId();
  const [found, setFound] = useState<{ edition: EditionChoice; preview: EditionPreview } | null>(null);
  const [mode, setMode] = useState<EditionChange["mode"]>("ADD");
  const [formats, setFormats] = useState<BookFormat[]>([]);
  const [main, setMain] = useState(false);
  const [keepEdits, setKeepEdits] = useState(true);
  const [error, setError] = useState<string>();
  const [isLoading, startLoading] = useTransition();
  const [isSaving, startSaving] = useTransition();

  const open = (edition: EditionChoice) =>
    startLoading(async () => {
      setError(undefined);
      const result = await previewEdition(userBookId, edition);
      if (!result.preview) {
        setError(result.error);
        return;
      }
      setFound({ edition, preview: result.preview });
      setMode(result.preview.alreadyEdition ? "REPLACE" : "ADD");
    });

  const save = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!found || isSaving) return;
    const change: EditionChange = mode === "REPLACE" ? { mode, keepEdits } : { mode, formats, main, keepEdits };
    startSaving(async () => {
      const result = await saveEdition(userBookId, found.edition, change);
      if (result.userBookId) onSaved(result.userBookId);
      else setError(result.error);
    });
  };

  const preview = found?.preview;
  // The new edition is what's shown, so the reader's own details matter.
  const isShown = mode === "REPLACE" || main;
  const confirmText = mode === "REPLACE" ? "Replace" : "Add edition";

  return (
    <BookDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      heading='Another edition'
      description={
        preview
          ? "Check that it’s the one you want, then choose what to do with it."
          : "Find a translation, or the edition you own, by its title or ISBN."
      }
      formId={`${uid}-form`}
      confirmText={isSaving ? "Saving…" : confirmText}
      btnDisabled={!found || isSaving}
    >
      {preview ? (
        <form id={`${uid}-form`} onSubmit={save} className='flex flex-col gap-4'>
          <EditionComparison now={preview.now} next={isShown && keepEdits ? preview.nextWithEdits : preview.next} />
          <Button type='button' variant='link' className='h-auto w-fit px-0' onClick={() => setFound(null)}>
            Find a different one
          </Button>
          <RadioGroup
            aria-label='What to do with this edition'
            value={mode}
            onValueChange={(value) => setMode(value as EditionChange["mode"])}
          >
            <Field orientation='horizontal'>
              <RadioGroupItem id={`${uid}-add`} value='ADD' disabled={preview.alreadyEdition} />
              <FieldLabel htmlFor={`${uid}-add`} className='font-normal'>
                Keep both editions
              </FieldLabel>
            </Field>
            <Field orientation='horizontal'>
              <RadioGroupItem id={`${uid}-replace`} value='REPLACE' />
              <FieldLabel htmlFor={`${uid}-replace`} className='font-normal'>
                Replace the current edition
              </FieldLabel>
            </Field>
          </RadioGroup>
          {preview.alreadyEdition && (
            <FieldDescription>This book already has that edition, so it can only take the main one’s place.</FieldDescription>
          )}
          {mode === "ADD" && (
            <>
              <EditionFormats formats={formats} onChange={setFormats} />
              <Field orientation='horizontal'>
                <Checkbox id={`${uid}-main`} checked={main} onCheckedChange={setMain} />
                <FieldLabel htmlFor={`${uid}-main`} className='font-normal'>
                  Show this edition as the main one
                </FieldLabel>
              </Field>
            </>
          )}
          {preview.hasEdits && isShown && <KeepEditsChoice keep={keepEdits} onChange={setKeepEdits} />}
          {(mode === "REPLACE" || preview.merges) && <p className='text-sm text-muted-foreground'>{outcome(preview)}</p>}
          <FieldError>{error}</FieldError>
        </form>
      ) : (
        <div className='flex flex-col gap-4'>
          <TitleSearchField
            id={`${uid}-title`}
            invalid={false}
            pickOnly
            onFound={({ ref, isbn13 }) => {
              if (ref) open(ref);
              else if (isbn13) open({ isbn: isbn13 });
            }}
          />
          <IsbnLookupField id={`${uid}-isbn`} pickOnly onFound={(_preview, isbn) => open({ isbn })} />
          {isLoading && (
            <p role='status' className='flex items-center gap-2 text-sm text-muted-foreground'>
              <Loader className='spin-in' size={14} /> Comparing the editions…
            </p>
          )}
          <FieldError>{error}</FieldError>
        </div>
      )}
    </BookDialog>
  );
}
