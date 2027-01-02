"use client";

import { BookCover } from "@/components/common/BookCover";
import { BookDialog } from "@/components/common/BookDialogs";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { editionLabel } from "@/lib/edition-label";
import { FORMAT_LABELS } from "@/lib/formats";
import { makeMainEdition, removeEdition } from "@/server/library/editions.controller";
import type { BookDetails, BookEditionDetails } from "@/types/books.type";
import type { EditionResult } from "@/types/library.type";
import { EllipsisVertical, Merge, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { EditEditionDialog } from "./EditEditionDialog";
import { FindEditionDialog } from "./FindEditionDialog";
import { KeepEditsChoice } from "./KeepEditsChoice";
import { MergeDialog } from "./MergeDialog";

// The editions of a book, the main one first, with what can be done to each (F8).
// `onChanged` gets the id of the book's library entry, which is another once it's merged
// into one the reader had.
export function Editions({
  book,
  onChanged,
}: Readonly<{ book: BookDetails; onChanged: (userBookId: string) => void }>) {
  const [isFinding, setFinding] = useState(false);
  const [isMerging, setMerging] = useState(false);
  const [editing, setEditing] = useState<BookEditionDetails | null>(null);
  const [choosing, setChoosing] = useState<BookEditionDetails | null>(null);
  const [removing, setRemoving] = useState<BookEditionDetails | null>(null);
  const [keepEdits, setKeepEdits] = useState(true);
  const [busy, startChange] = useTransition();

  const change = (action: () => Promise<EditionResult>) =>
    startChange(async () => {
      const { error } = await action();
      if (error) toast.add({ description: error, type: "error" });
      else onChanged(book.id);
    });

  const makeMain = (edition: BookEditionDetails, keep: boolean) =>
    change(() => makeMainEdition(book.id, edition.bookId, keep));

  return (
    <section aria-labelledby='book-editions-heading' className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-b pb-2'>
        <h2 id='book-editions-heading' className='text-lg font-semibold'>
          Editions
        </h2>
        <div className='flex flex-wrap justify-end gap-x-4 gap-y-1'>
          <Button variant='link' className='h-auto px-0' onClick={() => setFinding(true)}>
            <Plus aria-hidden /> Add or replace
          </Button>
          <Button variant='link' className='h-auto px-0' onClick={() => setMerging(true)}>
            <Merge aria-hidden /> Merge with another book
          </Button>
        </div>
      </div>
      <ul className='flex flex-col gap-3'>
        {book.editions.map((edition) => (
          <li key={edition.bookId} className='flex gap-3'>
            <BookCover src={edition.coverUrl ?? null} lazy className='h-18 w-12 shrink-0' width={48} height={72} />
            <div className='flex min-w-0 grow flex-col gap-0.5 text-sm'>
              <p className='font-semibold wrap-anywhere'>
                {edition.title}
                {edition.main && book.editions.length > 1 && (
                  <span className='ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'>Main</span>
                )}
              </p>
              <p className='text-muted-foreground wrap-anywhere'>{editionLabel(edition)}</p>
              <p className='text-muted-foreground'>
                {edition.formats.map((format) => FORMAT_LABELS[format].title).join(", ") || "Not owned"}
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant='ghost' size='icon' disabled={busy} aria-label={`Actions for the edition ${edition.title}`} />}
              >
                <EllipsisVertical size={20} />
              </DropdownMenuTrigger>
              <DropdownMenuContent className='w-fit'>
                <DropdownMenuItem onClick={() => setEditing(edition)}>Edit language and formats</DropdownMenuItem>
                {!edition.main && (
                  <>
                    <DropdownMenuItem onClick={() => (book.hasOwnDetails ? setChoosing(edition) : makeMain(edition, true))}>
                      Make it the main edition
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setRemoving(edition)}>Remove</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ))}
      </ul>

      {isFinding && (
        <FindEditionDialog
          userBookId={book.id}
          onClose={() => setFinding(false)}
          onSaved={(userBookId) => {
            setFinding(false);
            onChanged(userBookId);
          }}
        />
      )}
      {isMerging && (
        <MergeDialog
          userBookId={book.id}
          onClose={() => setMerging(false)}
          onMerged={() => {
            setMerging(false);
            onChanged(book.id);
          }}
        />
      )}
      {editing && (
        <EditEditionDialog
          userBookId={book.id}
          edition={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged(book.id);
          }}
        />
      )}
      {choosing && (
        <BookDialog
          open
          onOpenChange={(isOpen) => {
            if (!isOpen) setChoosing(null);
          }}
          heading='Make it the main edition'
          description={choosing.title}
          confirmText='Make main'
          onConfirm={() => makeMain(choosing, keepEdits)}
        >
          <KeepEditsChoice keep={keepEdits} onChange={setKeepEdits} />
        </BookDialog>
      )}
      {removing && (
        <BookDialog
          open
          onOpenChange={(isOpen) => {
            if (!isOpen) setRemoving(null);
          }}
          heading='Remove this edition?'
          description={`“${removing.title}” and its formats are taken off this book. The book’s list, reads and dates stay.`}
          confirmText='Remove'
          btnVariant='destructive'
          onConfirm={() => change(() => removeEdition(book.id, removing.bookId))}
        />
      )}
    </section>
  );
}
