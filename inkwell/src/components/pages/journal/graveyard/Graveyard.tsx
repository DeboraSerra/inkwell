import { notYet } from "@/lib/year-text";
import type { Grave } from "@/types/graveyard.type";
import { cn } from "cn";
import Link from "next/link";
import { Grass } from "./Grass";

// Each place's stone: its color and shape, and how it has sunk.
const STONES = [
  "bg-(--stone-1) rounded-t-[50%_34%] -rotate-[1.2deg]",
  "bg-(--stone-2) rounded-t-[1.75rem] rotate-1",
  "bg-(--stone-3) rounded-t-[50%_24%] -rotate-[0.4deg]",
  "bg-(--stone-1) rounded-t-[50%_30%] rotate-[1.3deg]",
  "bg-(--stone-2) rounded-t-[1.5rem] -rotate-[0.8deg]",
  "bg-(--stone-3) rounded-t-[50%_34%] rotate-[0.6deg]",
];

const Stone = ({
  grave: { bookId, title, dates, percent },
  place,
}: Readonly<{ grave: Grave; place: number }>) => (
  <Link
    href={`/books/${bookId}`}
    className={cn(
      "group/stone flex min-h-0 w-[88%] max-w-48 grow origin-bottom flex-col items-center justify-center rounded-b-sm px-1 pt-4 pb-3 text-center text-sm leading-4 focus-ring @xs:px-2 @4xl:text-base @4xl:leading-5",
      "bg-[linear-gradient(100deg,#ffffff66,transparent_45%,#0000001c)] shadow-[inset_0_0_0_2px_#0000001a,2px_1px_0_var(--stone-side)]",
      STONES[place % STONES.length],
    )}
  >
    <span className='line-clamp-2 shrink-0 px-1 text-lg leading-5 font-bold wrap-anywhere underline-offset-2 @xs:line-clamp-3 group-hover/stone:underline @4xl:text-xl @4xl:leading-5.5'>
      {title}
    </span>{" "}
    <span className='mt-1 whitespace-nowrap'>
      {dates ?? (
        <>
          <span aria-hidden>? – ?</span>
          <span className='sr-only'>dates unknown</span>
        </>
      )}
    </span>{" "}
    {percent !== null && <span>stopped at {percent}%</span>}
  </Link>
);

// A page of the books given up on in the year (11j1), each under its stone, which opens it.
export const Graveyard = ({
  year,
  graves,
}: Readonly<{ year: number; graves: Grave[] }>) => {
  if (graves.length === 0) {
    return (
      <p className='text-center text-lg text-balance text-muted-foreground'>
        Nothing rests here. No books given up on {notYet(year)}.
      </p>
    );
  }
  return (
    <ul
      aria-label='Graves'
      // Three rows fill the page, up to a stone's own size.
      className='grid auto-rows-[min(11.5rem,calc((27.5rem+var(--page-extra))/3))] grid-cols-2'
    >
      {graves.map((grave, place) => (
        <li key={grave.id} className='flex min-h-0 flex-col items-center pt-1.5'>
          <Stone grave={grave} place={place} />
          <Grass
            className={cn(
              "pointer-events-none relative -mt-1.5 h-[0.8125rem] shrink-0 self-start",
              // One alone in its row has all of the row's ground.
              place === graves.length - 1 && place % 2 === 0 ? "w-[200%]" : "w-full",
            )}
          />
        </li>
      ))}
    </ul>
  );
};
