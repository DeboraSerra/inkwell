"use client";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { heartBook } from "@/server/library/library.controller";
import type { ShelfBook } from "@/types/books.type";
import { cn } from "cn";
import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { useBooksContext } from "@/hooks/use-books-context";

// Marks a wishlist book as one the reader really wants (8.3c), on its card and
// its page: outlined when off, filled when on. Nothing on any other list. It
// fills at once and goes back if saving fails; the shelf then reloads, since
// hearted books come first. `onChanged` lets the book's page show it again.
export function HeartButton({
  book,
  onChanged,
}: Readonly<{ book: Pick<ShelfBook, "id" | "title" | "status" | "hearted">; onChanged?: () => void }>) {
  const { refresh } = useBooksContext();
  const [busy, startTransition] = useTransition();
  const [hearted, setHearted] = useState(book.hearted);
  // A reload that brings another value (changed on the book's page) wins.
  const [loaded, setLoaded] = useState(book.hearted);
  if (loaded !== book.hearted) {
    setLoaded(book.hearted);
    setHearted(book.hearted);
  }
  if (book.status !== "WISHLIST") return null;

  const toggle = () => {
    // Ignored rather than disabled while saving, which would drop the focus.
    if (busy) return;
    const next = !hearted;
    setHearted(next);
    startTransition(async () => {
      const { error } = await heartBook(book.id, next);
      if (error) {
        setHearted(!next);
        toast.add({ description: error, type: "error" });
        return;
      }
      refresh();
      onChanged?.();
    });
  };

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      aria-label={`Mark ${book.title} as most wanted`}
      aria-pressed={hearted}
      title='Most wanted'
      onClick={toggle}
      // Above the card's link, like the menu beside it.
      className='relative z-10 cursor-pointer'
    >
      <Heart size={20} aria-hidden='true' className={cn(hearted && "fill-current")} />
    </Button>
  );
}
