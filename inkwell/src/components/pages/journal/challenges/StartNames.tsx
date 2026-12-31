import { dealAuthors, dealGenres } from "@/server/challenges/challenge.controller";
import { AUTHORS_PER_CARD, GENRES_PER_CARD } from "@/server/challenges/challenge.rules";
import type { ReactNode } from "react";
import { StartCardDialog } from "./StartCardDialog";

const CARDS = {
  AUTHORS: {
    title: "Your new authors",
    description: "From your TBR, and none you have read before. Shuffle until you like them. Once started, they stay the same.",
    count: AUTHORS_PER_CARD,
    deal: dealAuthors,
  },
  GENRES: {
    title: "Your genres",
    description: "Each has a book in your TBR. Shuffle until you like them. Once started, they stay the same.",
    count: GENRES_PER_CARD,
    deal: dealGenres,
  },
};

// The authors (F21) or genres (F22) of a new card, seen before starting it. `children` is
// the line that opens it.
export const StartNames = ({
  kind,
  year,
  isStarting,
  onStart,
  className,
  children,
}: Readonly<{
  kind: keyof typeof CARDS;
  year: number;
  isStarting: boolean;
  onStart: (names: string[]) => void;
  className: string;
  children: ReactNode;
}>) => {
  const { title, description, count, deal } = CARDS[kind];
  return (
    <StartCardDialog<string[]>
      title={title}
      description={description}
      isStarting={isStarting}
      deal={() => deal(year)}
      onStart={onStart}
      spoken={(names) => `${names.join(", ")}.`}
      trigger={children}
      className={className}
    >
      {(names) => (
        <ul className='grid auto-rows-[3.5rem] grid-cols-2 gap-2 text-sm'>
          {Array.from({ length: count }, (_, index) => (
            <li key={names?.[index] ?? index} className='flex items-center justify-center rounded-md border bg-muted px-2 text-center leading-tight'>
              <span className='line-clamp-2 wrap-anywhere'>{names?.[index]}</span>
            </li>
          ))}
        </ul>
      )}
    </StartCardDialog>
  );
};
