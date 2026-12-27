import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { Plus } from "lucide-react";
import { useState } from "react";
import { TbrDialog } from "./TbrDialog";

// The last cover in the row, and the only one when nothing is being read: it
// opens the TBR to pick the next book.
export const AddBook = ({
  active,
  onAdded,
}: Readonly<{ active: boolean; onAdded: (bookId: string) => void }>) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type='button'
        aria-haspopup='dialog'
        tabIndex={active ? undefined : -1}
        onClick={() => setOpen(true)}
        className={cn(
          buttonVariants({ variant: "radial" }),
          "aspect-2/3 h-auto w-full flex-col gap-2 rounded-md border-2 border-dashed border-primary/40 p-1 text-xs whitespace-normal hover:border-primary focus-ring focus-visible:ring-inset",
        )}
      >
        <span className='flex size-8 items-center justify-center rounded-full border border-primary/40 bg-background'>
          <Plus aria-hidden />
        </span>
        <span>
          Add a book <span className='sr-only'>from your TBR</span>
        </span>
      </button>
      <TbrDialog open={open} onOpenChange={setOpen} onChosen={onAdded} />
    </>
  );
};
