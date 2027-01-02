import { Button } from "@/components/ui/button";
import type { BookPick } from "@/types/librarian.type";
import { BookOpenText, Shuffle } from "lucide-react";
import type { ReactNode } from "react";

// Without `onPick`, something else picks (the die). Without others, the book shown is the
// only one there is to pick.
export const PickButtons = ({
  pick: { book, reading, isBusy, startReading },
  onPick,
  hasOthers = true,
  children,
}: Readonly<{
  pick: BookPick;
  onPick?: () => void;
  hasOthers?: boolean;
  children?: ReactNode;
}>) => (
  <div aria-busy={isBusy} className='flex flex-wrap gap-2'>
    {onPick && (
      <Button
        key='pick'
        variant={book ? "outline" : "default"}
        onClick={onPick}
        disabled={Boolean(book) && !hasOthers}
      >
        <Shuffle aria-hidden /> {book || reading ? "Pick another" : "Pick a book"}
      </Button>
    )}
    {book && (
      <Button key='start' onClick={() => startReading(book)}>
        <BookOpenText aria-hidden /> Start reading
      </Button>
    )}
    {children}
  </div>
);
