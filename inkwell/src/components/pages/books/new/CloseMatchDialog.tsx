"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ReplaceableDocument } from "@/types/books.type";
import { useId, useState } from "react";

const documentLabel = ({ title, authors }: ReplaceableDocument) =>
  authors.length > 0 ? `${title}, by ${authors.join(", ")}` : `${title}, with no author`;

// Asks whether a found book replaces one of the reader's documents that may be
// the same book (8.3b). Shown while it's mounted. Nothing is saved here: the choice goes with the form,
// and closing the dialog keeps both.
export function CloseMatchDialog({
  title,
  documents,
  onReplace,
  onClose,
}: Readonly<{
  title: string;
  documents: ReplaceableDocument[];
  onReplace: (document: ReplaceableDocument) => void;
  onClose: () => void;
}>) {
  const uid = useId();
  const [chosenId, setChosenId] = useState(documents[0].id);
  const several = documents.length > 1;

  return (
    <BookDialog
      heading={several ? "Replace one of your documents?" : "Replace your document?"}
      description={
        several
          ? `These documents are a close match for “${title}”. Do you want to replace one with the public book? Its list, reads and dates are kept.`
          : `This document is a close match for “${title}”. Do you want to replace it with the public book? Its list, reads and dates are kept.`
      }
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onConfirm={() => {
        const chosen = documents.find(({ id }) => id === chosenId);
        if (chosen) onReplace(chosen);
      }}
      confirmText='Replace'
      cancelText='Keep both'
    >
      {several ? (
        <RadioGroup
          aria-label='Document to replace'
          value={chosenId}
          onValueChange={(value) => setChosenId(String(value))}
          className='flex flex-col gap-2'
        >
          {documents.map((document) => (
            <Field key={document.id} orientation='horizontal'>
              <RadioGroupItem id={`${uid}-${document.id}`} value={document.id} />
              <FieldLabel htmlFor={`${uid}-${document.id}`} className='font-normal wrap-anywhere'>
                {documentLabel(document)}
              </FieldLabel>
            </Field>
          ))}
        </RadioGroup>
      ) : (
        <p className='text-sm wrap-anywhere'>{documentLabel(documents[0])}</p>
      )}
    </BookDialog>
  );
}
