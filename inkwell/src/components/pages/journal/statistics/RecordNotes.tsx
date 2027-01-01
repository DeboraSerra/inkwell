import { BookCover } from "@/components/common/BookCover";
import { recordNotes } from "@/lib/record-notes";
import { notYet } from "@/lib/year-text";
import type { RecordNote, YearRecords } from "@/types/stats.type";
import { cn } from "cn";
import Link from "next/link";

// How each place's note was stuck on: its color, and a little crooked.
const COLORS = ["bg-(--note-1)", "bg-(--note-2)", "bg-(--note-3)"];
const TILTS = [
  "-rotate-[1.4deg]",
  "rotate-1",
  "rotate-[0.8deg]",
  "-rotate-[1.2deg]",
  "-rotate-[0.8deg]",
  "rotate-[1.4deg]",
  "rotate-[1.2deg]",
  "-rotate-1",
];

const Note = ({
  note: { name, value, book, detail },
  place,
}: Readonly<{ note: RecordNote; place: number }>) => (
  <li className={cn("relative", TILTS[place % TILTS.length])}>
    {/* The shadow under its loose end. */}
    <span
      aria-hidden
      className={cn(
        "absolute inset-x-1.5 bottom-0.5 h-5 shadow-[0_0.375rem_0.375rem_#0005]",
        place % 2 ? "rotate-[1.5deg]" : "rotate-[-1.5deg]",
      )}
    />
    <div
      className={cn(
        "relative flex h-full items-center gap-1.5 px-1.5 pt-3 pb-1 @xs:gap-2 @xs:px-2 @4xl:gap-3 @4xl:px-3",
        // Darker where the glue is, lighter where it curls.
        "bg-[linear-gradient(#0000000f_0_1rem,transparent_1.375rem),linear-gradient(170deg,transparent_60%,#ffffff55)]",
        place % 2
          ? "rounded-bl-[1.375rem_0.3125rem]"
          : "rounded-br-[1.375rem_0.3125rem]",
        COLORS[place % COLORS.length],
        !book && "justify-center text-center",
      )}
    >
      {book && (
        <BookCover
          src={book.coverUrl}
          className='aspect-2/3 h-[calc(3rem+var(--page-extra)/6)] w-auto shadow-md @xs:h-[calc(3.75rem+var(--page-extra)/6)] @4xl:h-[calc(4.5rem+var(--page-extra)/6)]'
          width={68}
          height={102}
        />
      )}
      <span className='flex min-w-0 flex-col text-[calc(0.875rem+var(--page-extra)/36)] leading-[calc(0.875rem+var(--page-extra)/30)] @4xl:text-[calc(1rem+var(--page-extra)/36)] @4xl:leading-[calc(1.125rem+var(--page-extra)/30)]'>
        <span>{name}</span>{" "}
        <span
          className={cn(
            "text-lg leading-[calc(1.375rem+var(--page-extra)/24)] font-bold whitespace-nowrap @xs:text-[calc(1.25rem+var(--page-extra)/24)] @4xl:text-[calc(1.5rem+var(--page-extra)/24)] @4xl:leading-[calc(1.75rem+var(--page-extra)/24)]",
            !book &&
              "text-2xl leading-[calc(1.75rem+var(--page-extra)/24)] @xs:text-[calc(1.5rem+var(--page-extra)/24)] @4xl:text-[calc(1.875rem+var(--page-extra)/24)] @4xl:leading-[calc(2rem+var(--page-extra)/24)]",
          )}
        >
          {value}
        </span>{" "}
        {book && (
          // The whole note opens the book.
          <Link
            href={`/books/${book.id}`}
            className={cn(
              // The slanted letters end past their line, where they'd be cut.
              "rounded-sm pr-1 underline-offset-2 after:absolute after:inset-0 hover:underline focus-ring focus-visible:ring-inset",
              detail ? "line-clamp-1" : "line-clamp-2",
            )}
          >
            {book.title}
          </Link>
        )}{" "}
        {detail && (
          <span className={cn("line-clamp-2 pr-1", !book && "pl-1")}>
            {detail}
          </span>
        )}
      </span>
    </div>
  </li>
);

// The year's records (11i8), each on a sticky note (the look the user chose).
export const RecordNotes = ({
  year,
  current,
  records,
}: Readonly<{ year: number; current: number; records: YearRecords }>) => {
  const notes = recordNotes(records);
  if (notes.length === 0) {
    return (
      <p className='text-center text-lg text-balance text-muted-foreground'>
        No records {notYet(year, current)}. They come from the books you finish and the
        progress you log.
      </p>
    );
  }
  return (
    <ul
      aria-label='Records'
      // Four rows fill the page, and what's on the notes grows with them.
      className='-mx-1 grid auto-rows-[calc((27.5rem+var(--page-extra)-1.5rem)/4)] grid-cols-2 gap-2 @4xl:mx-0 @4xl:gap-x-4'
    >
      {notes.map((note, place) => (
        <Note key={note.name} note={note} place={place} />
      ))}
    </ul>
  );
};
