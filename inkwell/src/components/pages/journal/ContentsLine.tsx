import type { CSSProperties, ReactNode } from "react";

export const CONTENTS_LINE = "group flex h-(--contents-line) w-full items-baseline gap-2 rounded-sm py-[calc((var(--contents-line)-1.5rem)/2)] text-left focus-ring";

// On the list: each line's height, less with many of them, so they never make their page
// taller than the notebook's others. Under 24px they'd be too small to tap.
export const contentsLines = (lines: number) =>
  ({ "--contents-line": `clamp(1.5rem, (28rem + var(--page-extra)) / ${Math.max(1, lines)}, 2.25rem)` }) as CSSProperties;

// A line of the contents, and of the challenges to pick: a name, dotted across to
// what's at its end. The space isn't drawn: it keeps the two apart when read aloud.
export const ContentsLine = ({ name, children }: Readonly<{ name: string; children: ReactNode }>) => (
  <>
    <span className='truncate pr-1 underline-offset-4 group-hover:underline'>{name}</span>{" "}
    <span aria-hidden className='min-w-3 grow border-b border-dotted border-muted-foreground' />
    {children}
  </>
);
