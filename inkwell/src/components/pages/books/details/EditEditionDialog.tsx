"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGE_NAMES } from "@/server/books/language.rules";
import { updateEdition } from "@/server/library/editions.controller";
import type { BookEditionDetails } from "@/types/books.type";
import { type SubmitEvent, useId, useState, useTransition } from "react";
import { FormatChoice } from "@/components/common/FormFields/FormatChoice";

const LANGUAGES = [
  { label: "Not set", value: "" },
  ...[...LANGUAGE_NAMES].map(([value, label]) => ({ label, value })).sort((a, b) => a.label.localeCompare(b.label)),
];

// The language of one edition and the formats it's owned in. Shown while it's mounted.
export function EditEditionDialog({
  userBookId,
  edition,
  onClose,
  onSaved,
}: Readonly<{ userBookId: string; edition: BookEditionDetails; onClose: () => void; onSaved: () => void }>) {
  const uid = useId();
  const [formats, setFormats] = useState(edition.formats);
  const [language, setLanguage] = useState(edition.language ?? "");
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

  const save = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    startSaving(async () => {
      const result = await updateEdition(userBookId, edition.bookId, { formats, language: language || null });
      if (result.error) setError(result.error);
      else onSaved();
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      heading='Edit edition'
      description={edition.title}
      formId={`${uid}-form`}
      confirmText={isSaving ? "Saving…" : "Save"}
      btnDisabled={isSaving}
    >
      <form id={`${uid}-form`} onSubmit={save} className='flex flex-col gap-4'>
        <Field className='w-fit'>
          <FieldLabel id={`${uid}-language`}>Language</FieldLabel>
          <Select items={LANGUAGES} value={language} onValueChange={(value: string | null) => setLanguage(value ?? "")}>
            <SelectTrigger aria-labelledby={`${uid}-language`} className='min-w-44'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className='max-h-72'>
              <SelectGroup>
                {LANGUAGES.map((item) => (
                  <SelectItem key={item.value || "none"} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <FormatChoice legend='Formats owned in this edition' formats={formats} onChange={setFormats} />
        <FieldError>{error}</FieldError>
      </form>
    </BookDialog>
  );
}
