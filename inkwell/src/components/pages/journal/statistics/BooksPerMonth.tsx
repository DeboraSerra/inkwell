"use client";

import { useToday } from "@/hooks/useToday";
import { comparedYears, yearSpines } from "@/lib/year-spines";
import { notYet } from "@/lib/year-text";
import type { FinishedYear } from "@/types/stats.type";
import { useState } from "react";
import { Bookcase } from "./Bookcase";
import { MonthTable } from "./MonthTable";
import { YearKey } from "./YearKey";

const TITLE = "Books finished each month";

// The months of the notebook's year against up to four years before it (11i1).
export const BooksPerMonth = ({
  year,
  finished,
}: Readonly<{ year: number; finished: FinishedYear[] }>) => {
  const [off, setOff] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const today = useToday();
  const years = comparedYears(finished, year).map((one) => one.year);
  const spines = yearSpines(finished, year, off, today);

  return (
    <div className='relative flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-1 @4xl:h-[calc(28rem+var(--page-extra))]'>
      <p className='text-center text-xl @4xl:text-2xl'>{TITLE}</p>
      {!years.includes(year) && (
        <p className='text-center text-lg leading-5 text-muted-foreground'>
          No books finished {notYet(year)}.
        </p>
      )}
      {years.length > 0 && (
        <>
          <Bookcase
            spines={spines}
            lit={spines.some((one) => one.year === lit) ? lit : null}
          />
          <MonthTable title={TITLE} spines={spines} />
          <YearKey
            own={year}
            years={years}
            spines={spines}
            onLight={setLit}
            onToggle={(one) =>
              setOff((now) =>
                now.includes(one)
                  ? now.filter((other) => other !== one)
                  : [...now, one],
              )
            }
          />
        </>
      )}
    </div>
  );
};
