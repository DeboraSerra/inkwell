"use client";

import { Frame } from "@/components/common/Frame";
import { pickAnyBook } from "@/server/librarian/librarian.controller";
import Link from "next/link";
import { usePick } from "@/hooks/use-pick";
import { PickButtons } from "./PickButtons";
import { PickResult } from "./PickResult";

// A random pick, for a reader in no particular mood.
export function AnyBook({
  count,
  forChallenges,
}: Readonly<{ count: number; forChallenges: boolean }>) {
  const pick = usePick();
  const { book, reading } = pick;

  return (
    <Frame title='Any book'>
      {count === 0 && !book && !reading && (
        <p className='text-muted-foreground'>
          Your TBR is empty.{" "}
          <Link
            href='/books/new'
            className='rounded-sm underline underline-offset-4 hover:text-foreground focus-ring'
          >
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
      <PickResult
        pick={pick}
        startedOverText="You've seen your whole TBR, so it started over."
      />
      {(count > 0 || book) && (
        <PickButtons
          pick={pick}
          onPick={() =>
            pick.pick((picked) => pickAnyBook(picked, forChallenges))
          }
        />
      )}
    </Frame>
  );
}
