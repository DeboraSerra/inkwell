import type { ReactNode } from "react";

export const CONTENTS_LINE = "group flex min-h-9 w-full items-baseline gap-2 rounded-sm py-1.5 text-left focus-ring";

// A line of the contents, and of the challenges to pick: a name, dotted across to
// what's at its end. The space isn't drawn: it keeps the two apart when read aloud.
export const ContentsLine = ({ name, children }: Readonly<{ name: string; children: ReactNode }>) => (
  <>
    <span className='underline-offset-4 group-hover:underline'>{name}</span>{" "}
    <span aria-hidden className='grow border-b border-dotted border-muted-foreground' />
    {children}
  </>
);
