"use client";

import { Switch } from "@/components/ui/switch";
import type { BookTraits } from "@/types/librarian.type";
import { useId, useState } from "react";
import { AnyBook } from "./AnyBook";
import { Questions } from "./Questions";

// The ways to pick that favor books for the reader's challenges (F37), with a switch to
// turn it off while the page is open. Not the dice: the reader chose those books.
export function Picks({
  books,
  hasChallenges,
}: Readonly<{ books: BookTraits[]; hasChallenges: boolean }>) {
  const id = useId();
  const [isOn, setIsOn] = useState(true);
  const forChallenges = hasChallenges && isOn;
  return (
    <>
      {hasChallenges && books.length > 0 && (
        <div className='flex items-center justify-between gap-4'>
          <div>
            <label htmlFor={id} className='font-medium'>
              For my challenges
            </label>
            <p id={`${id}-about`} className='text-sm text-muted-foreground'>
              Books that fit an empty square come first.
            </p>
          </div>
          <Switch
            id={id}
            checked={isOn}
            onCheckedChange={setIsOn}
            aria-describedby={`${id}-about`}
          />
        </div>
      )}
      <Questions books={books} forChallenges={forChallenges} />
      <AnyBook count={books.length} forChallenges={forChallenges} />
    </>
  );
}
