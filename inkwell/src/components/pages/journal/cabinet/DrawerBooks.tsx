import { BookLinks } from "@/components/common/BookLinks";
import type { DrawerRow } from "@/types/drawers.type";

// The books in a drawer: those finished, and apart from them an author's on the TBR (asked
// by the user). A publisher's are all finished, so they need no heading.
export const DrawerBooks = ({ of, row: { finished, tbr } }: Readonly<{ of: string; row: DrawerRow }>) => {
  if (!tbr) return finished.length > 0 && <BookLinks label={`${of}: finished`} books={finished} />;
  return [
    { heading: "Finished", books: finished },
    { heading: "TBR", books: tbr },
  ].map(
    ({ heading, books }) =>
      books.length > 0 && (
        <div key={heading} className='flex flex-col gap-1'>
          <p className='text-xs font-semibold text-muted-foreground'>
            {heading} ({books.length})
          </p>
          <BookLinks label={`${of}: ${heading}`} books={books} />
        </div>
      ),
  );
};
