import { PopoverContent, PopoverTitle } from "@/components/ui/popover";
import type { ListedBook } from "@/types/stats.type";
import { BookLinks } from "./BookLinks";

// What a calendar day, a month's bar or a count opens: its books, each linking to its page.
export const BookList = ({
  title,
  books,
}: Readonly<{ title: string; books: ListedBook[] }>) => (
  <PopoverContent className='max-h-80 w-64 gap-2 overflow-y-auto'>
    <PopoverTitle>{title}</PopoverTitle>
    <BookLinks books={books} />
  </PopoverContent>
);
