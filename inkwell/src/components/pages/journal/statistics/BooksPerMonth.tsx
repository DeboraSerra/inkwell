"use client";

import { useToday } from "@/hooks/useToday";
import { drawnYears, firstPlaces, MOST_YEARS, togglePlace, yearLines } from "@/lib/year-lines";
import { notYet } from "@/lib/year-text";
import type { FinishedYear } from "@/types/stats.type";
import { useState } from "react";
import { MonthChart } from "./MonthChart";
import { MonthTable } from "./MonthTable";
import { YearKey } from "./YearKey";

const TITLE = "Books finished each month";

// The months of the notebook's year against other years' (11i1).
export const BooksPerMonth = ({ year, finished }: Readonly<{ year: number; finished: FinishedYear[] }>) => {
  const [places, setPlaces] = useState(() => firstPlaces(finished, year));
  const today = useToday();
  const drawn = drawnYears(finished).map((one) => one.year);
  const lines = yearLines(finished, year, places, today);
  const isFull = !places.includes(null);
  const undated = finished.reduce((sum, one) => sum + one.undated, 0);
  return (
    <div className='relative flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-1 @4xl:h-[calc(28rem+var(--page-extra))]'>
      <p className='text-center text-xl @4xl:text-2xl'>{TITLE}</p>
      {!drawn.includes(year) && <p className='text-center text-lg leading-5 text-muted-foreground'>No books finished {notYet(year)}.</p>}
      {drawn.length > 0 && (
        <>
          <MonthChart own={year} lines={lines} />
          <MonthTable title={TITLE} lines={lines} />
          <YearKey own={year} years={drawn} lines={lines} isFull={isFull} onToggle={(one) => setPlaces((now) => togglePlace(now, one))} />
        </>
      )}
      {isFull && drawn.length > MOST_YEARS && <p className='text-center text-base leading-5 text-muted-foreground'>Up to {MOST_YEARS} years at once.</p>}
      {undated > 0 && (
        <p className='text-center text-base leading-5 text-muted-foreground'>
          {undated === 1 ? "1 book has only a year, so it isn't here." : `${undated} books have only a year, so they aren't here.`}
        </p>
      )}
    </div>
  );
};
