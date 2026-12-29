"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { TextField } from "@/components/common/FormFields/TextField";
import { toast } from "@/components/ui/toast";
import { saveEpitaph } from "@/server/graveyard/graveyard.controller";
import { EPITAPH_MAX, epitaphLine } from "@/server/graveyard/graveyard.rules";
import type { Grave } from "@/types/graveyard.type";
import { BookOpen } from "lucide-react";
import Link from "next/link";
import {
  type SubmitEvent,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { GraveDates } from "./GraveDates";

// What a stone opens (11j2): its book's whole title and page, and its epitaph to write,
// change or remove, in any year (asked by the user).
export const GraveDialog = ({
  grave: { id: readId, bookId, title, dates, percent, epitaph },
  onClose,
  finalFocus,
}: Readonly<{
  grave: Grave;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) => {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState(epitaph ?? "");
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

  // Not a form action: React resets those, which would lose what was typed when
  // the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const text = epitaphLine(typed);
    startSaving(async () => {
      const result = await saveEpitaph(readId, text);
      if (result.error) {
        setError(result.error);
        field.current?.focus();
        return;
      }
      onClose();
      if (text || epitaph)
        toast.add({
          description: text
            ? "Your epitaph is saved."
            : "Your epitaph is removed.",
        });
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={<span className='block pr-7 wrap-anywhere'>{title}</span>}
      description={
        <>
          <GraveDates dates={dates} />
          {percent !== null && ` · stopped at ${percent}%`}
        </>
      }
      confirmText='Save'
      formId={`${id}-form`}
      btnDisabled={isSaving}
      finalFocus={finalFocus}
    >
      <Link
        href={`/books/${bookId}`}
        className='flex items-center gap-2 self-start rounded-sm py-1 text-sm font-medium underline-offset-4 hover:underline focus-ring'
      >
        <BookOpen size={16} aria-hidden />
        Go to the book
      </Link>
      <form
        id={`${id}-form`}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSaving}
      >
        <TextField
          ref={field}
          id={`${id}-epitaph`}
          name='epitaph'
          label='Epitaph'
          autoComplete='off'
          defaultValue={typed}
          onChange={(event) => setTyped(event.currentTarget.value)}
          error={error}
        />
        <small className='flex justify-end'>
          {epitaphLine(typed).length}/{EPITAPH_MAX}
        </small>
      </form>
    </BookDialog>
  );
};
