import { AUTHORS_PER_CARD } from "@/server/challenges/challenge.rules";
import { dealAuthors } from "@/server/challenges/challenge.controller";
import type { ReactNode } from "react";
import { StartCardDialog } from "../StartCardDialog";

// The authors of a new card, seen before starting it (F21). `children` is the line that
// opens it.
export const StartAuthors = ({
  year,
  isStarting,
  onStart,
  className,
  children,
}: Readonly<{ year: number; isStarting: boolean; onStart: (authors: string[]) => void; className: string; children: ReactNode }>) => (
  <StartCardDialog<string[]>
    title='Your new authors'
    description='From your TBR, and none you have read before. Shuffle until you like them. Once started, they stay the same.'
    isStarting={isStarting}
    deal={() => dealAuthors(year)}
    onStart={onStart}
    spoken={(authors) => `${authors.join(", ")}.`}
    trigger={children}
    className={className}
  >
    {(authors) => (
      <ul className='grid auto-rows-[3.5rem] grid-cols-2 gap-2 text-sm'>
        {Array.from({ length: AUTHORS_PER_CARD }, (_, index) => (
          <li key={authors?.[index] ?? index} className='flex items-center justify-center rounded-md border bg-muted px-2 text-center leading-tight'>
            <span className='line-clamp-2 wrap-anywhere'>{authors?.[index]}</span>
          </li>
        ))}
      </ul>
    )}
  </StartCardDialog>
);
