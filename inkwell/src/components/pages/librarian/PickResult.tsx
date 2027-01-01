import type { BookPick } from "@/types/librarian.type";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { PickedBookCard } from "./PickedBookCard";

const LINK =
  "rounded-sm underline underline-offset-4 hover:text-foreground focus-ring";

// The book picked, or the note that it's being read now, and what went wrong.
export function PickResult({
  pick: { book, fits, reading, startedOver, error },
  startedOverText,
  matchesText,
}: Readonly<{ pick: BookPick; startedOverText: string; matchesText?: string }>) {
  const text = startedOver ? startedOverText : book && matchesText;
  const readingNote = useRef<HTMLParagraphElement>(null);

  // "Start reading" goes once it's used, so the focus moves to what replaces it.
  useEffect(() => {
    if (reading) readingNote.current?.focus();
  }, [reading]);

  return (
    <>
      {book && <PickedBookCard book={book} fits={fits} />}
      {reading && (
        <p
          ref={readingNote}
          tabIndex={-1}
          className='w-fit rounded-sm wrap-anywhere focus-ring'
        >
          <span className='font-semibold'>{reading.title}</span> is on your
          Reading list now. Track it from{" "}
          <Link href='/' className={LINK}>
            Home
          </Link>
          .
        </p>
      )}
      <p
        role='status'
        className={text ? "text-sm text-muted-foreground" : "sr-only"}
      >
        {book && <span className='sr-only'>Picked {book.title}. </span>}
        {text}
      </p>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </>
  );
}
