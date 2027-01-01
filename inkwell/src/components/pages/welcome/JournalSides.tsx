import { cn } from "cn";

const SIDE = "absolute hidden in-data-flying:block";
const BAND = "absolute bg-primary brightness-75";

// The closed journal's sides, so it's a book and not a sheet of paper while it flies (F32e):
// its spine, and the edges of its pages between its covers. Its sizes are set by
// useJournalFlight, from the cover's.
export const JournalSides = () => (
  <div aria-hidden className='contents'>
    <div className={cn(SIDE, "top-[calc(var(--top)+var(--height))] left-(--left) h-(--thickness) w-(--width) origin-top -rotate-x-90 border-y-[calc(var(--thickness)*0.13)] border-l-[calc(var(--width)*0.07)] border-big-stone-900 bg-[#b98a5c]")}>
      <div className='absolute inset-0 bg-[repeating-linear-gradient(#0000_0_3px,#5c3a1a40_3px_4px)]' />
      <div className={cn(BAND, "right-6 w-2.5 -inset-y-[calc(var(--thickness)*0.13)]")} />
    </div>
    <div className={cn(SIDE, "top-(--top) left-[calc(var(--left)-var(--thickness))] h-(--height) w-(--thickness) origin-right -rotate-y-90 bg-big-stone-900")}>
      <div className={cn(BAND, "inset-x-0 top-[18%] h-2")} />
      <div className={cn(BAND, "inset-x-0 bottom-[10%] h-2")} />
    </div>
    <div className={cn(SIDE, "top-(--top) left-[calc(var(--left)+var(--width))] h-(--height) w-(--thickness) origin-left rotate-y-90 border-x-[calc(var(--thickness)*0.13)] border-big-stone-900 bg-[#b98a5c]")} />
  </div>
);
