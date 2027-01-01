"use client";

import { useIsExample } from "@/hooks/use-is-example";
import { useToday } from "@/hooks/useToday";
import { notYet } from "@/lib/year-text";
import type { Grave } from "@/types/graveyard.type";
import { cn } from "cn";
import { type MouseEvent, useId, useRef, useState } from "react";
import { GraveDates } from "./GraveDates";
import { GraveDialog } from "./GraveDialog";
import { Grass } from "./Grass";

// Each place's stone: its shape, how it has sunk, and its color.
const SHAPES = [
  "rounded-t-[50%_34%] -rotate-[1.2deg]",
  "rounded-t-[1.75rem] rotate-1",
  "rounded-t-[50%_24%] -rotate-[0.4deg]",
  "rounded-t-[50%_30%] rotate-[1.3deg]",
  "rounded-t-[1.5rem] -rotate-[0.8deg]",
  "rounded-t-[50%_34%] rotate-[0.6deg]",
];
const COLORS = ["bg-(--stone-1)", "bg-(--stone-2)", "bg-(--stone-3)"];

const Stone = ({
  grave: { title, dates, percent, epitaph },
  place,
  wear,
  onOpen,
}: Readonly<{ grave: Grave; place: number; wear: string; onOpen?: (stone: HTMLElement) => void }>) => {
  const Holder = onOpen ? "button" : "div";
  return (
  <Holder
    {...(onOpen && { type: "button", "aria-haspopup": "dialog", onClick: (event: MouseEvent<HTMLElement>) => onOpen(event.currentTarget) })}
    className={cn(
      "group/stone relative isolate flex min-h-0 w-[93%] max-w-52 grow origin-bottom flex-col items-center justify-center rounded-b-sm px-1 pt-2.5 pb-1.5 text-center text-shadow-[0_1px_0_#ffffff80] text-sm leading-4 focus-ring @xs:px-2 @4xl:text-base @4xl:leading-5",
      SHAPES[place % SHAPES.length],
      onOpen && "cursor-pointer",
    )}
  >
    {/* Its shadow on the ground. */}
    <span aria-hidden className='absolute -right-1.5 -bottom-1 left-1 -z-20 h-3 rounded-full bg-big-stone-950/45 blur-xs' />
    {/* Behind the words, so its worn edges leave them alone, and down into the earth. */}
    <span aria-hidden style={{ filter: `url(#${wear})` }} className={cn("absolute inset-x-0 top-0 -bottom-0.5 -z-10 rounded-[inherit] stone", COLORS[place % COLORS.length])} />
    <span className='line-clamp-2 shrink-0 px-1 text-[1.0625rem] leading-4.5 font-bold wrap-anywhere underline-offset-2 [button>&]:group-hover/stone:underline @4xl:text-xl @4xl:leading-5'>
      {title}
    </span>{" "}
    <span className='mt-0.5 whitespace-nowrap @4xl:leading-4.5'>
      <GraveDates dates={dates} />
    </span>{" "}
    {percent !== null && <span className='@4xl:leading-4.5'>stopped at {percent}%</span>}{" "}
    {epitaph && <span className='mt-0.5 shrink-0 leading-3.5 wrap-anywhere @4xl:leading-4.5'>“{epitaph}”</span>}
  </Holder>
  );
};

// A page of the books given up on in the year (11j1), each under its stone, which opens
// its dialog.
export const Graveyard = ({
  year,
  graves,
}: Readonly<{ year: number; graves: Grave[] }>) => {
  const wear = useId();
  const current = Number(useToday().slice(0, 4));
  const isExample = useIsExample();
  const [openedId, setOpenedId] = useState<string>();
  const stone = useRef<HTMLElement>(null);
  const opened = graves.find(({ id }) => id === openedId);

  const open = (id: string, from: HTMLElement) => {
    stone.current = from;
    setOpenedId(id);
  };

  if (graves.length === 0) {
    return (
      <p className='text-center text-lg text-balance text-muted-foreground'>
        Nothing rests here. No books given up on {notYet(year, current)}.
      </p>
    );
  }
  return (
    <>
      <svg aria-hidden className='absolute size-0'>
        <filter id={wear} x='-5%' y='-5%' width='110%' height='110%'>
          <feTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='3' seed='7' />
          <feDisplacementMap in='SourceGraphic' scale='6' xChannelSelector='R' yChannelSelector='G' />
        </filter>
      </svg>
      <ul
        aria-label='Graves'
        // Three rows fill the page, up to a stone's own size.
        className='isolate grid auto-rows-[min(11.5rem,calc((28.5rem+var(--page-extra))/3))] grid-cols-2'
      >
        {graves.map((grave, place) => (
          <li key={grave.id} className='flex min-h-0 flex-col items-center pt-1'>
            <Stone grave={grave} place={place} wear={wear} onOpen={isExample ? undefined : (from) => open(grave.id, from)} />
            {/* The first of each row grows the whole row's, so it has no seam. */}
            {place % 2 === 0 ? (
              <Grass className='pointer-events-none relative z-10 -mt-4.25 w-[200%] shrink-0 self-start mask-b-from-75%' />
            ) : (
              <span aria-hidden className='h-2.75 shrink-0' />
            )}
          </li>
        ))}
      </ul>
      {opened && <GraveDialog key={opened.id} grave={opened} onClose={() => setOpenedId(undefined)} finalFocus={() => stone.current ?? true} />}
    </>
  );
};
