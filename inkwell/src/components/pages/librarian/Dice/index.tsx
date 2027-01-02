"use client";

import { Frame } from "@/components/common/Frame";
import { prefersStill } from "@/lib/prefers-still";
import { Button } from "@/components/ui/button";
import { rollDice } from "@/server/librarian/librarian.controller";
import { dieFor } from "@/server/librarian/librarian.rules";
import type { ListedBook } from "@/types/books.type";
import type { DieFace } from "@/types/librarian.type";
import { LibraryBig } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePick } from "@/hooks/use-pick";
import { PickButtons } from "../PickButtons";
import { PickResult } from "../PickResult";
import { DiceBooksDialog } from "./DiceBooksDialog";
import { DiceCovers } from "./DiceCovers";
import { Die } from "./Die";

const ROLL_MS = 1200;
// Long enough to read which empty number it landed on.
const EMPTY_MS = 1100;

// Centred, so the phone's tab bar never covers it.
const show = (element: HTMLElement | null) =>
  element?.scrollIntoView?.({
    block: "center",
    behavior: prefersStill() ? "auto" : "smooth",
  });

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Choose some TBR books, then roll the die that fits them to pick one. The server rolls; the die here only shows what it rolled.
export function Dice({ count }: Readonly<{ count: number }>) {
  const [books, setBooks] = useState<ListedBook[]>([]);
  // Put there for a challenge, so the reader ticked none of them.
  const [isByChance, setIsByChance] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const [face, setFace] = useState<DieFace>({});
  // It's on the Reading list now, so it can't be rolled again.
  const pick = usePick((book) => {
    setBooks((current) => current.filter(({ id }) => id !== book.id));
    setFace({});
  });

  // The result opens under the die, which on a phone can be off the screen.
  const resultRef = useRef<HTMLDivElement>(null);
  const pickedId = pick.book?.id;
  useEffect(() => {
    if (pickedId) show(resultRef.current);
  }, [pickedId]);

  // So does the die, once the books are chosen.
  const dieRef = useRef<HTMLDivElement>(null);
  const justChose = useRef(false);
  useEffect(() => {
    if (justChose.current && books.length > 0) show(dieRef.current);
    justChose.current = false;
  }, [books]);

  const sides = dieFor(books.length);

  // Plays every roll in turn, stopping on each empty number.
  const play = async (rolls: number[]) => {
    for (const [index, value] of rolls.entries()) {
      setFace({ isRolling: true });
      await wait(ROLL_MS);
      setFace({ value });
      if (index < rolls.length - 1) await wait(EMPTY_MS);
    }
  };

  const roll = () => {
    if (pick.isBusy) return;
    pick.clear();
    const isStill = prefersStill();
    setFace({ isRolling: !isStill });
    pick.pick(async () => {
      try {
        const result = await rollDice(books.map(({ id }) => id));
        const rolls = result.rolls ?? [];
        if (isStill || rolls.length === 0) setFace({ value: rolls.at(-1) });
        else await play(rolls);
        return result;
      } catch (error) {
        setFace({});
        throw error;
      }
    });
  };

  const isEmptyRoll = face.value !== undefined && face.value > books.length;
  const canRoll = books.length >= 2;

  return (
    <Frame title='Roll the dice'>
      {count < 2 && !pick.reading ? (
        <p className='text-muted-foreground'>
          With at least 2 books on your TBR, you can roll for one of them.
        </p>
      ) : (
        <>
          {books.length === 0 && (
            <p className='text-muted-foreground'>
              Torn between a few books? Put them on a die and roll.
            </p>
          )}
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
            <Button
              variant='outline'
              aria-haspopup='dialog'
              onClick={() => !pick.isBusy && setIsChoosing(true)}
            >
              <LibraryBig aria-hidden />{" "}
              {books.length ? "Change the books" : "Choose the books"}
            </Button>
            <p className='text-sm text-muted-foreground'>
              {!canRoll && `${books.length} chosen. You need at least 2.`}
            </p>
          </div>
          {books.length > 0 && (
            <DiceCovers books={books} landedOn={face.value} />
          )}
          {canRoll && (
            <div ref={dieRef} className='flex flex-col items-center gap-1'>
              <button
                type='button'
                aria-busy={pick.isBusy}
                onClick={roll}
                className='cursor-pointer touch-manipulation rounded-xl p-3 focus-ring motion-safe:transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95'
              >
                <span className='sr-only'>
                  {pick.book ? "Roll again" : "Roll the die"}
                </span>
                <Die sides={sides} {...face} className='size-28' />
              </button>
              <p role='status' className='min-h-6 text-center'>
                {!face.isRolling &&
                  face.value === undefined &&
                  "Tap the die to roll it."}
                {face.isRolling && "Rolling..."}
                {isEmptyRoll && "No book there, so it rolls again."}
              </p>
            </div>
          )}
          <div ref={resultRef} className='flex flex-col gap-3 empty:hidden'>
            <PickResult pick={pick} startedOverText='' />
            {pick.book && <PickButtons pick={pick} />}
          </div>
        </>
      )}
      <DiceBooksDialog
        open={isChoosing}
        onClose={() => setIsChoosing(false)}
        chosen={isByChance ? [] : books}
        onChoose={(next, nextIsByChance) => {
          pick.clear();
          setFace({});
          justChose.current = true;
          setBooks(next);
          setIsByChance(nextIsByChance);
        }}
      />
    </Frame>
  );
}
