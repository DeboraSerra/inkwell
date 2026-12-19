import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BookFormat, ReadingStatus } from "@/generated/prisma/enums";
import { useBookActions } from "@/hooks/useBookActions";
import { moveTargets } from "@/server/library/shelf-filters";
import type { ShelfBook } from "@/types/books.type";
import type { BookActionsOptions } from "@/types/ui.type";
import { Edit, EllipsisVertical, Sparkles, Trash } from "lucide-react";
import { useState } from "react";
import { BookDialog } from "./BookDialogs";
import { EnrichDocumentsDialog } from "./BookDialogs/EnrichDocumentsDialog";
import { EditBookDialog } from "./BookDialogs/EditBookDialog";
import { MoveBookDialog } from "./BookDialogs/MoveBookDialog";
import { FORMAT_LABELS } from "./formats";

// A book's actions, on a shelf card or on the book's own page (`onPage`: what
// to do after a change or a removal).
export const BookCardMenu = ({
  book,
  onPage,
}: Readonly<{ book: ShelfBook; onPage?: BookActionsOptions }>) => {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [movingTo, setMovingTo] = useState<ReadingStatus | null>(null);
  const { busy, move, setFormats, moveWithDates, edit, remove, enrich } =
    useBookActions(book, onPage);
  const chooseTarget = (status: ReadingStatus) => {
    if (status === ReadingStatus.READING || status === ReadingStatus.FINISHED)
      setMovingTo(status);
    else move(status);
  };
  const targets = moveTargets(book);

  const toggleFormat = (format: BookFormat, checked: boolean) =>
    setFormats(
      checked
        ? [...book.formats, format]
        : book.formats.filter((item) => item !== format),
    );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${book.title}`}
          render={
            <Button
              variant='ghost'
              size='icon'
              // Above the card's link, which covers the card.
              className='relative z-10 cursor-pointer flex items-center justify-center'
            />
          }
        >
          <EllipsisVertical size={20} />
        </DropdownMenuTrigger>

        <DropdownMenuContent className="w-fit">
          <DropdownMenuSub>
            <DropdownMenuSubTrigger disabled={busy}>
              Mark as
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className='max-w-40 w-fit'>
              {targets.map(({ status, label }) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => chooseTarget(status)}
                >
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger disabled={busy}>
              Formats owned
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className='max-w-40 w-fit'>
              {Object.values(BookFormat).map((format) => (
                <DropdownMenuCheckboxItem
                  key={format}
                  checked={book.formats.includes(format)}
                  onCheckedChange={(checked) => toggleFormat(format, checked)}
                >
                  {FORMAT_LABELS[format].title}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem disabled={busy} onClick={() => setEditing(true)}>
            <Edit size={16} /> Edit
          </DropdownMenuItem>
          {book.canEnrich && (
            <DropdownMenuItem disabled={busy} onClick={() => setEnriching(true)}>
              <Sparkles size={16} /> Enrich with AI
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={busy} onClick={() => setDeleting(true)}>
            <Trash size={16} /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {movingTo && (
        <MoveBookDialog
          book={book}
          status={movingTo}
          onClose={() => setMovingTo(null)}
          onSave={(formData) => moveWithDates(movingTo, formData)}
        />
      )}
      <EditBookDialog
        book={book}
        open={editing}
        onOpenChange={setEditing}
        onSave={edit}
      />
      <EnrichDocumentsDialog
        selected={1}
        selectedLabel={`This document, “${book.title}”`}
        open={enriching}
        onOpenChange={setEnriching}
        onConfirm={enrich}
      />
      <BookDialog
        heading='Delete this book?'
        description={`“${book.title}” will be removed from your library, along with your formats and read dates. This can’t be undone.`}
        open={deleting}
        onOpenChange={setDeleting}
        onConfirm={remove}
        btnVariant='destructive'
        confirmText='Delete'
      />
    </>
  );
};
