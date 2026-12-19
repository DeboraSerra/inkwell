"use client";

import { useEffect, useId, useState } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { countDocumentsToEnrich } from "@/server/enrichment/enrichment.controller";
import { BookDialog } from ".";

const documentCount = (count: number) => (count === 1 ? "1 document" : `${count} documents`);

// Confirms sending private documents to the AI (8.2e), from a book's menu or
// the shelf's selection: the chosen ones (`selected` of them, described by
// `selectedLabel`), or every one in the library still waiting, when there are
// more of those.
export const EnrichDocumentsDialog = ({
  selected,
  selectedLabel,
  open,
  onOpenChange,
  onConfirm,
}: Readonly<{
  selected: number;
  selectedLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (all: boolean) => void;
}>) => {
  const uid = useId();
  const [waiting, setWaiting] = useState<number | null>(null);
  const [scope, setScope] = useState<"selected" | "all">("selected");

  // Counted each time it opens, since a batch sent meanwhile changes it.
  useEffect(() => {
    if (!open) return;
    let current = true;
    setScope("selected");
    const load = async () => {
      const count = await countDocumentsToEnrich();
      if (current) setWaiting(count);
    };
    load();
    return () => {
      current = false;
    };
  }, [open]);

  const choice = waiting !== null && waiting > selected;

  return (
    <BookDialog
      heading='Enrich with AI?'
      description='Titles, subtitles, authors, years, pages and any synopses are sent to Anthropic’s Claude to suggest genres, tropes and tags. The files themselves are never sent. Documents sent together get their genres and tags within a day.'
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={() => onConfirm(choice && scope === "all")}
      confirmText='Enrich'
    >
      {choice ? (
        <RadioGroup
          aria-label='Documents to enrich'
          value={scope}
          onValueChange={(value) => setScope(value === "all" ? "all" : "selected")}
          className='flex flex-col gap-2'
        >
          <Field orientation='horizontal' className='w-fit'>
            <RadioGroupItem id={`${uid}-selected`} value='selected' />
            <FieldLabel htmlFor={`${uid}-selected`} className='font-normal'>
              {selectedLabel}
            </FieldLabel>
          </Field>
          <Field orientation='horizontal' className='w-fit'>
            <RadioGroupItem id={`${uid}-all`} value='all' />
            <FieldLabel htmlFor={`${uid}-all`} className='font-normal'>
              All {documentCount(waiting)} waiting in your library
            </FieldLabel>
          </Field>
        </RadioGroup>
      ) : (
        <p className='text-sm'>{selectedLabel}.</p>
      )}
    </BookDialog>
  );
};
