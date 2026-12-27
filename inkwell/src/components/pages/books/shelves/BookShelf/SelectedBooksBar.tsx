import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import type { ReadingStatus } from "@/generated/prisma/enums";
import { enrichAllLibraryBooks, enrichLibraryBooks } from "@/server/enrichment/enrichment.controller";
import { moveBooks, removeBooks } from "@/server/library/library.controller";
import { SHELVES } from "@/server/library/shelf-filters";
import { LIST_NAMES } from "@/server/library/status.rules";
import { Sparkles, Trash } from "lucide-react";
import { useLayoutEffect, useState, useTransition } from "react";
import { useBooksContext, useLoadedShelf } from "@/hooks/use-books-context";
import { BookDialog } from "@/components/common/BookDialogs";
import { EnrichBooksDialog } from "@/components/common/BookDialogs/EnrichBooksDialog";
import { refocusShelfIfLost } from "@/lib/shelf-focus";
import { useShelfSelection } from "@/hooks/use-shelf-selection";
import { MAX_SELECTED } from "@/components/contexts/ShelfSelectionContext";

const showError = (description: string) =>
  toast.add({ description, type: "error" });

const bookCount = (count: number) =>
  count === 1 ? "1 book" : `${count} books`;

export const SelectedBooksBar = () => {
  const { selected, select, clear } = useShelfSelection();
  const {
    shelf: { books },
    filters,
  } = useLoadedShelf();
  const { refresh } = useBooksContext();
  const [isPending, startTransition] = useTransition();
  const [deletingSelected, setDeletingSelected] = useState(false);
  const [enrichingSelected, setEnrichingSelected] = useState(false);
  // Selected books not enriched yet (8.2l); the server checks again.
  const waiting = books.filter(({ id, canEnrich }) => canEnrich && selected.includes(id));
  // The bar goes once nothing is selected, taking focus with it.
  useLayoutEffect(() => () => refocusShelfIfLost(), []);

  const moveSelected = (status: ReadingStatus) =>
    startTransition(async () => {
      const {
        error,
        moved = [],
        skipped = 0,
      } = await moveBooks(selected, status);
      if (error) {
        showError(error);
        return;
      }
      clear();
      refresh();
      const note = `Moved ${bookCount(moved.length)} to ${LIST_NAMES[status]}${
        skipped > 0 ? `, skipped ${skipped}` : ""
      }.`;
      toast.add({
        description: note,
        type: moved.length === 0 ? "error" : undefined,
      });
    });

  const deleteSelected = () =>
    startTransition(async () => {
      const { error, removed = 0 } = await removeBooks(selected);
      if (error) {
        showError(error);
        return;
      }
      clear();
      refresh();
      toast.add({
        description: `Removed ${bookCount(removed)} from your library.`,
      });
    });

  const enrichSelected = (all: boolean) =>
    startTransition(async () => {
      const { error, message } = all
        ? await enrichAllLibraryBooks()
        : await enrichLibraryBooks(waiting.map(({ id }) => id));
      if (error) {
        showError(error);
        return;
      }
      clear();
      if (message) toast.add({ description: message });
    });

  return (
    <div className='sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background p-2'>
      <div className='flex items-center flex-wrap gap-2'>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={isPending}
            render={<Button size='sm'>Move selected to</Button>}
          />
          <DropdownMenuContent className='w-40'>
            {SHELVES.filter(({ status }) => status !== filters.status).map(
              ({ status, label }) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => moveSelected(status)}
                >
                  {label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {waiting.length > 0 && (
          <>
            <Button
              size='sm'
              variant='outline'
              disabled={isPending}
              onClick={() => setEnrichingSelected(true)}
            >
              <Sparkles /> Enrich with AI
            </Button>
            <EnrichBooksDialog
              selected={waiting.length}
              selectedLabel={`The ${waiting.length === 1 ? "1 book" : `${waiting.length} books`} selected`}
              open={enrichingSelected}
              onOpenChange={setEnrichingSelected}
              onConfirm={enrichSelected}
            />
          </>
        )}
        <Button
          size='sm'
          variant='destructive'
          aria-label='Delete selected books'
          disabled={isPending}
          onClick={() => setDeletingSelected(true)}
        >
          <Trash />
        </Button>
        <BookDialog
          heading={`Delete ${bookCount(selected.length)}?`}
          description='The selected books will be removed from your library, along with your formats and read dates. This can’t be undone.'
          open={deletingSelected}
          onOpenChange={setDeletingSelected}
          onConfirm={deleteSelected}
          btnVariant='destructive'
          confirmText='Delete'
        />
        {selected.length < books.length && (
          <Button
            size='sm'
            variant='ghost'
            onClick={() => select(books.map(({ id }) => id))}
          >
            Select all {Math.min(books.length, MAX_SELECTED)}
          </Button>
        )}
        <Button size='sm' variant='ghost' onClick={clear}>
          Clear
        </Button>
      </div>
      <small className='text-sm' role='status'>
        {selected.length} selected
      </small>
    </div>
  );
};
