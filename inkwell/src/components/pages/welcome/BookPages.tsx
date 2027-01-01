import { capitalize } from "@/lib/capitalize";
import { LENGTH_LABELS } from "@/lib/length-labels";
import type { PublicBook } from "@/types/welcome.type";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";

// The library's card for a book, glued inside its cover, with what's known about it.
export const BookCard = ({ book, className }: Readonly<{ book: PublicBook; className?: string }>) => {
  const lines = [
    ["Title", book.title],
    ["Author", book.authors.join(", ")],
    ["Published", book.publishedYear],
    ["Pages", book.pageCount],
    ["Length", book.length && LENGTH_LABELS[book.length]],
    ["Genre", book.genre],
    ["Trope", book.trope],
    ["Tags", book.tags.map(capitalize).join(", ")],
  ].filter(([, value]) => value);
  return (
    <div className={cn("rounded-t-lg rounded-b-sm border border-border font-typed text-foreground shadow-md library-card", className)}>
      <p className='border-b-2 border-(--card-rule) px-3 pt-3 pb-1.5 text-center text-[0.9375rem] leading-5 font-bold tracking-[0.2em] uppercase'>Inkwell Library</p>
      <dl className='px-3 pb-3 text-[0.8125rem] leading-5'>
        {lines.map(([name, value]) => (
          <div key={name} className='flex gap-3 border-b border-(--card-line) py-1.5'>
            <dt className='w-19 shrink-0 font-bold'>{name}</dt>
            <dd className='min-w-0 wrap-anywhere'>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

// A synopsis this short is written larger, so its page isn't left empty.
const SHORT = 420;

// The page an open book shows: its title and what it's about.
export const TitlePage = ({ book, hasCard }: Readonly<{ book: PublicBook; hasCard: boolean }>) => {
  const synopsis = book.description?.trim() ?? "";
  return (
    <div className='px-[9%] py-8 font-serif'>
      <Dialog.Title className='text-center font-typed text-2xl leading-tight font-bold text-balance wrap-anywhere @sm:text-3xl'>{book.title}</Dialog.Title>
      <p className='mt-2 text-center italic'>by {book.authors.join(", ")}</p>
      <p aria-hidden className='my-5 flex items-center gap-3 text-(--cloth) before:h-px before:grow before:bg-current after:h-px after:grow after:bg-current'>
        <span className='text-xl leading-none'>❦</span>
      </p>
      <p
        className={cn(
          "whitespace-pre-line wrap-anywhere first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-typed first-letter:text-5xl first-letter:leading-[0.8] first-letter:font-bold first-letter:text-(--cloth)",
          synopsis.length < SHORT ? "text-lg leading-8" : "text-[0.9375rem] leading-6.5",
        )}
      >
        {synopsis}
      </p>
      {hasCard && <BookCard book={book} className='mt-8' />}
    </div>
  );
};
