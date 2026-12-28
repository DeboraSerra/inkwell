"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { PartialDateField } from "@/components/common/FormFields/PartialDateField";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { editBookReads } from "@/server/library/library.controller";
import { toDateValues } from "@/server/library/partial-date.rules";
import { readTimelineEntry } from "@/server/library/read-label.rules";
import type { BookDetails, BookDetailsRead } from "@/types/books.type";
import { PlusCircle, Trash2 } from "lucide-react";
import {
  type SubmitEvent,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";

// The form's text for one read's dates, under that read's field names
// (read1StartedYear, read1EndedMonth...).
function readValues(index: number, read: BookDetails["reads"][number]) {
  const prefixed = (values: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        `read${index}${key.charAt(0).toUpperCase()}${key.slice(1)}`,
        value,
      ]),
    );
  return {
    ...prefixed(
      toDateValues(
        "started",
        read.started?.date ?? null,
        read.started?.precision ?? "DAY",
      ),
    ),
    ...prefixed(
      toDateValues(
        "ended",
        read.ended?.date ?? null,
        read.ended?.precision ?? "DAY",
      ),
    ),
  };
}

const END_LEGENDS: Record<string, string> = {
  Finished: "Finished",
  DNF: "Stopped",
};

// Deletes one read from the form; the server deletes it on Save.
const DeleteReadButton = ({
  label,
  onClick,
}: Readonly<{ label: string; onClick: () => void }>) => (
  <Button
    type='button'
    variant='ghost'
    size='icon'
    aria-label={label}
    title='Delete these dates'
    onClick={onClick}
  >
    <Trash2 size={16} />
  </Button>
);

// As many reads as the server takes in one save (read-dates.schema).
const MAX_READS = 50;

const aggregateReadKinds = (reads: BookDetailsRead[]) => {
  const kinds: {
    badge: "Finished" | "Reading" | "DNF";
    list: BookDetailsRead[];
  }[] = [
    { badge: "Reading", list: [] },
    { badge: "DNF", list: [] },
    { badge: "Finished", list: [] },
  ];
  for (const read of reads) {
    const { badge } = readTimelineEntry(read);
    const kind = kinds.find((k) => k.badge === badge);
    if (kind) {
      kind.list.push(read);
    }
  }
  return kinds;
};

// Every read's dates on one form, the latest first as the page lists them. A
// date cleared here is cleared on the read; the current read has no end yet.
// + adds an earlier finished read, as in the book's edit dialog; one left
// empty adds nothing.
// Its own form rather than AddBookForm, which edits the book and its latest
// read (see AGENTS.md).
export function EditReadsDialog({
  book,
  open,
  onOpenChange,
  onSaved,
}: Readonly<{
  book: BookDetails;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}>) {
  const formId = useId();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  // Keys of the reads added with +, which have no id until saved.
  const [added, setAdded] = useState<string[]>([]);
  // Reads deleted here, which go on Save (Cancel keeps them).
  const [removed, setRemoved] = useState<string[]>([]);
  const canAdd = book.reads.length + added.length < MAX_READS;
  // Focus would fall to the page with the deleted read's button, so it goes
  // to the + button, which stays.
  const addButton = useRef<HTMLButtonElement>(null);
  const keepFocus = () =>
    requestAnimationFrame(() => addButton.current?.focus());
  const removeRead = (id: string) => {
    setRemoved((current) => [...current, id]);
    keepFocus();
  };
  const removeAdded = (key: string) => {
    setAdded((current) => current.filter((item) => item !== key));
    keepFocus();
  };
  const addRead = () =>
    setAdded((current) =>
      canAdd ? [...current, crypto.randomUUID()] : current,
    );

  // Not a form action: React resets those, which would lose what was typed
  // when the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await editBookReads(book.id, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(undefined);
      setAdded([]);
      setRemoved([]);
      onOpenChange(false);
      onSaved();
      toast.add({ description: "Read dates saved." });
    });
  };

  return (
    <BookDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setError(undefined);
          setAdded([]);
          setRemoved([]);
        }
        onOpenChange(next);
      }}
      heading={book.title}
      description='Edit the read dates'
      btnDisabled={isPending}
      confirmText={isPending ? "Saving..." : "Save"}
      formId={formId}
    >
      <form id={formId} onSubmit={handleSubmit} noValidate>
        <FieldGroup className='relative'>
          {aggregateReadKinds(book.reads).map(({ badge, list }) => {
            const isFinished = badge === "Finished";
            return (
              list.some((read) => !removed.includes(read.id)) && (
                <div key={badge} className='flex flex-col gap-3'>
                  <legend className='text-[16px] font-medium border-b pb-2 flex w-full justify-between'>
                    <span>{badge}</span>
                    {isFinished && canAdd && (
                      <Tooltip>
                        <TooltipTrigger
                          aria-label='Add another read'
                          onClick={addRead}
                          render={
                            <Button
                              ref={addButton}
                              type='button'
                              variant='ghost'
                              size='icon'
                              className='self-end'
                            />
                          }
                        >
                          <PlusCircle size={16} />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Add new set of dates</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </legend>
                  {list
                    .filter((read) => !removed.includes(read.id))
                    .map((read) => {
                      // Numbered across every group, so two groups never share
                      // field names.
                      const index = book.reads.indexOf(read) + 1;
                      const { badge } = readTimelineEntry(read);
                      const values = readValues(index, read);
                      const endLegend = END_LEGENDS[badge];
                      return (
                        <fieldset
                          key={read.id}
                          className='flex flex-col gap-3 pb-4'
                        >
                          <input
                            type='hidden'
                            name={`read${index}Id`}
                            value={read.id}
                          />
                          <div className='flex flex-wrap items-end gap-x-10 gap-y-4'>
                            <PartialDateField
                              name={`read${index}Started`}
                              legend='Started'
                              values={values}
                              labelClassName='text-xs text-muted-foreground'
                            />
                            {endLegend && (
                              <PartialDateField
                                name={`read${index}Ended`}
                                legend={endLegend}
                                values={values}
                                labelClassName='text-xs text-muted-foreground'
                              />
                            )}
                            {/* The current read goes by moving the book, not here. */}
                            {read.outcome !== null && (
                              <DeleteReadButton
                                label={`Delete the ${badge === "DNF" ? "DNF" : "finished"} read ${readTimelineEntry(read).dates ?? "with no dates"}`}
                                onClick={() => removeRead(read.id)}
                              />
                            )}
                          </div>
                        </fieldset>
                      );
                    })}
                </div>
              )
            );
          })}
          {/* A deleted read is still sent, so the server deletes it on Save. */}
          {book.reads.map(
            (read, position) =>
              removed.includes(read.id) && (
                <span key={read.id} hidden>
                  <input
                    type='hidden'
                    name={`read${position + 1}Id`}
                    value={read.id}
                  />
                  <input
                    type='hidden'
                    name={`read${position + 1}Delete`}
                    value='1'
                  />
                </span>
              ),
          )}
          {added.map((key, position) => {
            const index = book.reads.length + position + 1;
            return (
              <fieldset key={key} className='flex flex-col gap-3 pb-4'>
                <div className='flex flex-wrap items-end gap-x-10 gap-y-4'>
                  <PartialDateField
                    name={`read${index}Started`}
                    legend='Started'
                  />
                  <PartialDateField
                    name={`read${index}Ended`}
                    legend='Finished'
                  />
                  <DeleteReadButton
                    label={`Delete new read ${position + 1}`}
                    onClick={() => removeAdded(key)}
                  />
                </div>
              </fieldset>
            );
          })}
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
        </FieldGroup>
      </form>
    </BookDialog>
  );
}
