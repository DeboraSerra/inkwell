import { buttonVariants } from "@/components/ui/button";
import { shelfPath } from "@/server/library/shelf-filters";
import { cn } from "cn";
import { Plus } from "lucide-react";
import Link from "next/link";

// The last cover in the row, and the only one when nothing is being read: it
// opens the TBR to pick the next book.
export const AddBook = ({ active }: Readonly<{ active: boolean }>) => (
  <Link
    href={shelfPath("tbr")}
    tabIndex={active ? undefined : -1}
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
  </Link>
);
