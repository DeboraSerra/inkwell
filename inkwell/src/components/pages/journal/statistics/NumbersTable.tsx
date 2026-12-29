"use client";

import { MissingPages } from "@/components/common/MissingPages";
import { useToday } from "@/hooks/useToday";
import { MONTHS } from "@/lib/month-names";
import { UNDATED } from "@/lib/year-spines";
import type { YearCounts, YearNumbers } from "@/types/stats.type";
import { cn } from "cn";

// What was read, then in which formats, about as wide as each other.
const COLUMNS = [
  ["books", "Books", "@xs:w-[12%]"],
  ["pages", "Pages", "w-[28%] @xs:w-[21%]"],
  ["rereads", "Rereads", "@xs:w-[13.5%]"],
  ["ebooks", "Ebooks", "@xs:w-[13%]"],
  ["audiobooks", "Audio", "@xs:w-[12%]"],
  ["physical", "Physical", "@xs:w-[14.5%]"],
] as const;

const Count = ({ count }: Readonly<{ count: number }>) =>
  count > 0 ? (
    count.toLocaleString("en-US")
  ) : (
    <>
      <span aria-hidden className='text-muted-foreground'>
        –
      </span>
      <span className='sr-only'>0</span>
    </>
  );

// A year counted month by month, with its total (11i2). Months to come are left empty. On the
// smallest phones the columns' names don't fit side by side, and are written upwards.
export const NumbersTable = ({
  year,
  numbers: { months, undated, total },
}: Readonly<{ year: number; numbers: YearNumbers }>) => {
  const thisMonth = useToday().slice(0, 7);
  const cells = (
    counts: YearCounts,
    { when, isComing = false }: { when?: string; isComing?: boolean } = {},
  ) =>
    COLUMNS.map(([key]) => (
      <td key={key} className='relative'>
        {isComing ? null : <Count count={counts[key]} />}
        {key === "pages" && when && counts.missing.length > 0 && (
          <span className='absolute -top-1.5 right-0.5 leading-none text-(--pencil)'>
            <MissingPages books={counts.missing} when={when} />
          </span>
        )}
      </td>
    ));
  return (
    <div className='flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-1 @4xl:h-[calc(28rem+var(--page-extra))]'>
      <table className='min-h-0 w-full grow table-fixed border-collapse text-center text-base leading-5 whitespace-nowrap @min-[22rem]:text-lg @min-[22rem]:leading-5'>
        <thead>
          <tr className='border-b text-sm leading-4 @xs:text-xs @xs:leading-5 @min-[22rem]:text-sm @4xl:text-base'>
            <th scope='col' className='w-[16%] @xs:w-[14%]'>
              <span className='sr-only'>Month</span>
            </th>
            {COLUMNS.map(([key, name, width]) => (
              <th
                key={key}
                scope='col'
                className={cn(
                  "pb-0.5 align-bottom",
                  width,
                )}
              >
                <span className='@max-xs:inline-block @max-xs:rotate-180 @max-xs:[writing-mode:vertical-rl]'>
                  {name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MONTHS.map((name, index) => (
            <tr key={name} className='border-b'>
              <th scope='row' className='text-left font-normal'>
                <span aria-hidden>{name.slice(0, 3)}</span>
                <span className='sr-only'>{name}</span>
              </th>
              {cells(months[index], {
                when: `in ${name}`,
                isComing:
                  `${year}-${String(index + 1).padStart(2, "0")}` > thisMonth,
              })}
            </tr>
          ))}
          {undated && (
            <tr>
              <th
                scope='row'
                className='text-left text-xs leading-3.5 font-normal whitespace-normal'
              >
                {UNDATED}
              </th>
              {cells(undated, { when: "sometime in the year" })}
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className='border-t-2 border-foreground font-bold @min-[22rem]:text-xl'>
            <th scope='row' className='text-left'>
              {year}
            </th>
            {cells(total)}
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
