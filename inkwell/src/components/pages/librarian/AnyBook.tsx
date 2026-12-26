"use client";

import { Frame } from "@/components/common/Frame";
import { useBooksContext } from "@/components/pages/context";
import { Button } from "@/components/ui/button";
import { ReadingStatus } from "@/generated/prisma/enums";
import { pickAnyBook } from "@/server/librarian/librarian.controller";
import { changeBookStatus } from "@/server/library/library.controller";
import type { PickBookResult, PickedBook } from "@/types/librarian.type";
import { BookOpenText, Shuffle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { PickedBookCard } from "./PickedBookCard";

const LINK =
  "rounded-sm underline underline-offset-4 hover:text-foreground focus-ring";

// A random pick, for a reader in no particular mood. The books picked are only
// remembered while the page is open, so "Pick another" doesn't repeat them.
export function AnyBook({ count }: Readonly<{ count: number }>) {
  const router = useRouter();
  const { refresh } = useBooksContext();
  const [book, setBook] = useState<PickedBook>();
  const [picked, setPicked] = useState<string[]>([]);
  const [startedOver, setStartedOver] = useState(false);
  const [reading, setReading] = useState<PickedBook>();
  const [error, setError] = useState<string>();
  const [isBusy, startWork] = useTransition();
  const readingNote = useRef<HTMLParagraphElement>(null);

  // "Start reading" goes once it's used, so the focus moves to what replaces it.
  useEffect(() => {
    if (reading) readingNote.current?.focus();
  }, [reading]);

  const pick = () => {
    // Ignored rather than disabled while working, which would drop the focus.
    if (isBusy) return;
    startWork(async () => {
      const result: PickBookResult = await pickAnyBook(picked).catch(() => ({
        error: "No book could be picked. Try again.",
      }));
      setError(result.error);
      if (result.error) return;
      const { book: next, startedOver: again = false } = result;
      setReading(undefined);
      setBook(next);
      setStartedOver(again);
      if (next) setPicked(again ? [next.id] : [...picked, next.id]);
      // The TBR was emptied somewhere else.
      else router.refresh();
    });
  };

  const startReading = (chosen: PickedBook) => {
    if (isBusy) return;
    startWork(async () => {
      // With no start date: the first "I read today" sets it.
      const result = await changeBookStatus(
        chosen.id,
        ReadingStatus.READING,
      ).catch(() => ({
        error: "The book couldn't be moved. Try again.",
      }));
      setError(result.error);
      if (result.error) return;
      setBook(undefined);
      setStartedOver(false);
      setReading(chosen);
      router.refresh();
      // The shelves are kept in the app-wide context.
      refresh();
    });
  };

  return (
    <Frame title='Any book'>
      {count === 0 && !book && !reading && (
        <p className='text-muted-foreground'>
          Your TBR is empty.{" "}
          <Link href='/books/new' className={LINK}>
            Add a book to it
          </Link>
          .
        </p>
      )}
      {count > 0 && !book && !reading && (
        <p className='text-muted-foreground'>
          Not sure what you&apos;re in the mood for? Get a random book from your
          TBR.
        </p>
      )}
      {book && <PickedBookCard book={book} />}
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
        className={startedOver ? "text-sm text-muted-foreground" : "sr-only"}
      >
        {book && <span className='sr-only'>Picked {book.title}. </span>}
        {startedOver && "You've seen your whole TBR, so it started over."}
      </p>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
      {(count > 0 || book) && (
        <div aria-busy={isBusy} className='flex flex-wrap gap-2'>
          <Button
            key='pick'
            variant={book ? "outline" : "default"}
            onClick={pick}
          >
            <Shuffle aria-hidden />{" "}
            {book || reading ? "Pick another" : "Pick a book"}
          </Button>
          {book && (
            <Button key='start' onClick={() => startReading(book)}>
              <BookOpenText aria-hidden /> Start reading
            </Button>
          )}
        </div>
      )}
    </Frame>
  );
}
