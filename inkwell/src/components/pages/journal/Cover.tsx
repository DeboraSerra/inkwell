"use client";

import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useIsExample } from "@/hooks/use-is-example";
import { saveCover } from "@/server/notebook/notebook.controller";
import { DEFAULT_COVER_MESSAGE } from "@/server/notebook/notebook.rules";
import { Edit } from "lucide-react";
import { type SubmitEvent, useEffect, useId, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

// The closed notebook: the year, the reader's message and what it is. The
// pencil edits the message, which changes on the cover while it's typed. The
// cover keeps its colors in both themes, as the paper does. It fills the closed
// notebook, so the form goes to `formPlace`, under it.
export const Cover = ({
  year,
  message,
  formPlace,
}: Readonly<{ year: number; message: string | null; formPlace: HTMLElement | null }>) => {
  const id = useId();
  const isExample = useIsExample();
  const field = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const [isEditing, setIsEditing] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();
  const shown = (isEditing ? typed.trim() : message) || DEFAULT_COVER_MESSAGE;

  // What had the focus is gone after each switch.
  useEffect(() => {
    if (isEditing) {
      field.current?.focus();
      // With its buttons, which can be below the window.
      field.current?.form?.scrollIntoView({ block: "nearest" });
    } else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);

  const open = () => {
    setTyped(message ?? DEFAULT_COVER_MESSAGE);
    setIsEditing(true);
  };

  const close = () => {
    setError(undefined);
    setIsEditing(false);
  };

  // Not a form action: React resets those, which would lose what was typed
  // when the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isSaving) return;
    startSaving(async () => {
      const result = await saveCover(year, typed);
      if (result.error) {
        setError(result.error);
        return;
      }
      close();
      toast.add({ description: "Your cover is saved." });
    });
  };

  return (
    <>
      <section
        aria-label={`Cover of the ${year} reading journal`}
        className='dark @container relative flex min-w-0 flex-col justify-between gap-8 rounded-r-xl border-l-12 border-big-stone-900 bg-big-stone-700 p-8 pr-16 text-foreground shadow-xl @4xl:rounded-l-sm'
      >
        {/* The elastic band that keeps it closed. */}
        <div aria-hidden className='absolute inset-y-0 right-6 w-2.5 bg-primary shadow-md' />
        <p className='font-hand text-8xl leading-none font-bold text-anzac-300 @xs:text-9xl @xs:leading-none'>
          <span className='sr-only'>{year}</span>
          <span aria-hidden>
            {String(year).slice(0, 2)}
            <br />
            {String(year).slice(2)}
          </span>
        </p>
        <div>
          <h1 tabIndex={-1} className='font-hand text-5xl outline-none font-bold wrap-anywhere @xs:text-6xl'>{shown}</h1>
          <p className='mt-4 tracking-widest uppercase'>Reading journal</p>
        </div>
        {!isEditing && !isExample && (
          <Button
            ref={editButton}
            type='button'
            variant='ghost'
            size='icon'
            aria-label='Edit cover'
            onClick={open}
            className='absolute top-4 right-12'
          >
            <Edit size={16} />
          </Button>
        )}
      </section>
      {isEditing && formPlace && createPortal(
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-label='Edit cover'
          aria-busy={isSaving}
          className='flex flex-col gap-3'
        >
          <TextField
            ref={field}
            id={`${id}-message`}
            name='message'
            label='Message'
            hint={`Leave it blank for “${DEFAULT_COVER_MESSAGE}”.`}
            defaultValue={typed}
            autoComplete='off'
            onChange={(event) => setTyped(event.currentTarget.value)}
            error={error}
          />
          <div className='flex justify-end gap-2'>
            <Button type='button' variant='secondary' onClick={close}>
              Cancel
            </Button>
            <Button type='submit'>Save</Button>
          </div>
        </form>,
        formPlace,
      )}
    </>
  );
};
