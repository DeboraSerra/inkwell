"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { BookLabel, BookSearch } from "@/components/common/BookSearch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { canRollFor, diceChallenges } from "@/lib/dice-challenges";
import { pickSome } from "@/server/challenges/pick.rules";
import { loadDiceBooks } from "@/server/librarian/librarian.controller";
import { MAX_DICE_BOOKS } from "@/server/librarian/librarian.rules";
import type { ListedBook } from "@/types/books.type";
import type { DiceBook } from "@/types/librarian.type";
import { type SubmitEvent, useEffect, useId, useState } from "react";
import { ChallengeChoice } from "./ChallengeChoice";

const random = (below: number) => Math.floor(Math.random() * below);

function BookRow({
  book,
  checked,
  disabled,
  onCheckedChange,
}: Readonly<{
  book: ListedBook;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}>) {
  const id = useId();
  return (
    <li className='flex items-center gap-3 rounded-md px-2 hover:bg-muted has-data-disabled:opacity-50'>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <label
        htmlFor={id}
        className='flex min-w-0 grow cursor-pointer items-center gap-3 py-2'
      >
        <BookLabel book={book} />
      </label>
    </li>
  );
}

// Mounted each time the dialog opens, so the TBR is always the current one.
function DiceBooksForm({
  id,
  chosen,
  onChoose,
}: Readonly<{
  id: string;
  chosen: ListedBook[];
  onChoose: (books: ListedBook[], isByChance: boolean) => void;
}>) {
  const [books, setBooks] = useState<DiceBook[]>();
  const [tab, setTab] = useState("all");
  const [challengeId, setChallengeId] = useState<string>();
  // In the order they were ticked, which is their number on the die.
  const [ticked, setTicked] = useState(() => chosen.map((book) => book.id));
  const [error, setError] = useState<string>();

  useEffect(() => {
    let closed = false;
    const load = async () => {
      const result = await loadDiceBooks().catch(() => ({
        books: undefined,
        error: undefined,
      }));
      if (closed) return;
      const loaded = result.books;
      if (!loaded) {
        setError(
          result.error ??
            "Your TBR couldn't be loaded. Close this and try again.",
        );
        return;
      }
      setBooks(loaded);
      // A book can have left the TBR since it was chosen.
      setTicked((current) =>
        current.filter((bookId) => loaded.some((book) => book.id === bookId)),
      );
    };
    load();
    return () => {
      closed = true;
    };
  }, []);

  const challenges = diceChallenges(books ?? []);
  // The first one, until another is chosen.
  const challenge =
    challenges.find(({ id: one }) => one === challengeId) ??
    challenges.find(canRollFor);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!books) return;
    if (tab === "challenge" && challenge)
      onChoose(pickSome(challenge.books, MAX_DICE_BOOKS, random), true);
    else
      onChoose(
        ticked.flatMap(
          (bookId) => books.find((book) => book.id === bookId) ?? [],
        ),
        false,
      );
  };

  const isFull = ticked.length >= MAX_DICE_BOOKS;
  return (
    <form
      id={id}
      onSubmit={handleSubmit}
      className='flex min-w-0 flex-col gap-3'
    >
      {!books && !error && (
        <p role='status' className='text-muted-foreground'>
          Loading your TBR...
        </p>
      )}
      {books && (
        <Tabs value={tab} onValueChange={setTab} className='gap-3'>
          {/* With no challenge to roll for, there's only the TBR. */}
          {challenge && (
            <TabsList aria-label='Books to choose from' variant='pill'>
              <TabsTrigger value='all' className='px-2.5 text-foreground/80'>
                Whole TBR
              </TabsTrigger>
              <TabsTrigger
                value='challenge'
                className='px-2.5 text-foreground/80'
              >
                For a challenge
              </TabsTrigger>
            </TabsList>
          )}
          <TabsContent value='all' className='flex flex-col gap-3'>
            <p role='status' className='text-sm text-muted-foreground'>
              {ticked.length} of {MAX_DICE_BOOKS} chosen.
            </p>
            <BookSearch books={books}>
              {(book) => {
                const checked = ticked.includes(book.id);
                return (
                  <BookRow
                    key={book.id}
                    book={book}
                    checked={checked}
                    disabled={isFull && !checked}
                    onCheckedChange={(next) =>
                      setTicked(
                        next
                          ? [...ticked, book.id]
                          : ticked.filter((bookId) => bookId !== book.id),
                      )
                    }
                  />
                );
              }}
            </BookSearch>
          </TabsContent>
          {challenge && (
            <TabsContent value='challenge' className='flex flex-col gap-3'>
              <ChallengeChoice
                challenges={challenges}
                value={challenge.id}
                onChange={setChallengeId}
              />
            </TabsContent>
          )}
        </Tabs>
      )}
      {error && (
        <p role='alert' className='text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}

// The TBR, to choose the books that go on the die.
export function DiceBooksDialog({
  open,
  onClose,
  chosen,
  onChoose,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  chosen: ListedBook[];
  onChoose: (books: ListedBook[], isByChance: boolean) => void;
}>) {
  const formId = useId();
  return (
    <BookDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      heading='Which books are you rolling for?'
      confirmText='Put them on the die'
      formId={formId}
    >
      <DiceBooksForm
        id={formId}
        chosen={chosen}
        onChoose={(books, isByChance) => {
          onChoose(books, isByChance);
          onClose();
        }}
      />
    </BookDialog>
  );
}
