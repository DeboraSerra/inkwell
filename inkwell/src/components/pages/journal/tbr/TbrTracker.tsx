import type { TbrYear } from "@/types/tbr.type";

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Date(Date.UTC(2026, index)).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  }),
);

const COLUMNS = [
  ["initial", "Initial"],
  ["added", "Added"],
  ["removed", "Removed"],
  ["total", "Total"],
] as const;

// How the TBR grows and shrinks (11c1), drawn like the user's paper one: a row
// of boxes for each month, highlighted from below. Those of a month with no
// numbers are left empty, as on paper. Estimated months are in lighter ink (11c3).
export const TbrTracker = ({ tbr }: Readonly<{ tbr: TbrYear }>) => (
  <>
    <table className='w-full table-fixed border-separate border-spacing-0 text-center'>
      <thead>
        <tr className='text-sm leading-4 @4xl:text-lg @4xl:leading-5'>
          <th scope='col' className='w-[28%]'>
            <span className='sr-only'>Month</span>
          </th>
          {COLUMNS.map(([key, name]) => (
            <th key={key} scope='col' className='font-normal'>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {MONTHS.map((name, index) => {
          const month = tbr[index];
          return (
            <tr
              key={name}
              className='group/month h-7.5 @4xl:h-9'
              data-estimate={month?.isEstimate || undefined}
            >
              <th
                scope='row'
                className='text-left text-base leading-6 font-normal whitespace-nowrap @xs:text-lg @4xl:text-2xl'
              >
                <span className='highlighter'>{name}</span>
                {month?.isEstimate && (
                  <span className='sr-only'> (estimated)</span>
                )}
              </th>
              {COLUMNS.map(([key]) => (
                <td key={key} className='px-1 align-middle @4xl:px-3'>
                  <div className='h-5.5 border-[1.5px] border-foreground text-base leading-5 shadow-[-2px_2px_0] shadow-anzac-300/80 @max-xs:text-sm @max-xs:leading-5 @4xl:h-6 @4xl:text-xl @4xl:leading-5.5 group-data-estimate/month:text-muted-foreground'>
                    {month?.[key]}
                  </div>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  </>
);
