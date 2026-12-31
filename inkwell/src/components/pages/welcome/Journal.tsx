import type { JournalPlace } from "@/types/welcome.type";
import { cn } from "cn";
import Image from "next/image";

// The journal, closed, over a room's picture (F32c). It's a piece cut out of the same drawing,
// with its shadow, so it can be taken from there: opening it is F32e.
export const Journal = ({ place: { src, width, height, left, top, share }, className }: Readonly<{ place: JournalPlace; className?: string }>) => (
  <Image
    src={src}
    alt='A closed reading journal, with an elastic band and a ribbon'
    width={width}
    height={height}
    unoptimized
    style={{ left: `${left}%`, top: `${top}%`, width: `${share}%` }}
    className={cn("pointer-events-none absolute h-auto", className)}
  />
);
