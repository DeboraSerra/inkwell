"use client";

import type { JournalPlace } from "@/types/welcome.type";
import { cn } from "cn";
import Image from "next/image";
import { lazy, Suspense, useRef, useState } from "react";
import { flushSync } from "react-dom";

// The notebook is most of the page's code, so it's only loaded once someone is about to open it.
const load = () => import("./OpenJournal");
const OpenJournal = lazy(load);

// The journal, closed, over a room's picture (F32c). It's a piece cut out of the same drawing,
// with its shadow: that stays on the seat, and the journal, by its outline, is over it, so only
// the journal moves. A click takes it from there and opens it (F32e).
export const Journal = ({ place, className }: Readonly<{ place: JournalPlace; className?: string }>) => {
  const { src, width, height, left, top, share, outline, foot } = place;
  const button = useRef<HTMLButtonElement>(null);
  const journal = useRef<HTMLImageElement>(null);
  const [taken, setTaken] = useState<HTMLElement | null>(null);
  const picture = { src, width, height, unoptimized: true };
  const [corner] = outline.split(",");
  const shadowEnd = foot.bottom * 100 + 1;

  // Back in its place first, as a hidden one can't take the focus.
  const putBack = () => {
    flushSync(() => setTaken(null));
    button.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <button
        ref={button}
        type='button'
        aria-haspopup='dialog'
        onPointerEnter={load}
        onFocus={load}
        onClick={() => setTaken(journal.current)}
        style={{ left: `${left}%`, top: `${top}%`, width: `${share}%` }}
        className={cn("group/journal absolute cursor-pointer rounded-sm focus-ring", className)}
      >
        <Image
          {...picture}
          alt=''
          style={{ clipPath: `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${outline}, ${corner}, 0% 0%)` }}
          className={cn("h-auto w-full transition-opacity duration-300", taken && "opacity-0")}
        />
        {/* The shadow under it, but not under its ribbon, seen once it's lifted. */}
        <span
          aria-hidden
          style={{ clipPath: `polygon(${outline})`, backgroundImage: `linear-gradient(#000000b3 ${shadowEnd}%, #0000 ${shadowEnd}%)` }}
          className={cn("absolute inset-0 transition-opacity duration-300", taken && "opacity-0")} />
        <Image
          ref={journal}
          {...picture}
          alt='Open the example reading journal'
          style={{ clipPath: `polygon(${outline})` }}
          className={cn(
            "absolute inset-0 h-auto w-full transition-transform duration-200 group-hover/journal:-translate-y-[7%] group-focus-visible/journal:-translate-y-[7%] motion-reduce:transition-none",
            taken && "opacity-0",
          )}
        />
      </button>
      {taken && (
        <Suspense>
          <OpenJournal picture={taken} place={place} onBack={putBack} />
        </Suspense>
      )}
    </>
  );
};
