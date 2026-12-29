import { MONTHS } from "@/lib/month-names";
import { UNDATED } from "@/lib/year-spines";
import type { YearSpine } from "@/types/stats.type";

// What the bookcase shows, for screen readers.
export const MonthTable = ({
  title,
  spines,
}: Readonly<{ title: string; spines: YearSpine[] }>) => (
  <div className='sr-only'>
    <table>
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope='col'>Month</th>
          {spines.map(({ year }) => (
            <th key={year} scope='col'>
              {year}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {MONTHS.map((month, index) => (
          <tr key={month}>
            <th scope='row'>{month}</th>
            {spines.map(({ year, counts }) => (
              <td key={year}>{counts[index] ?? "Not yet"}</td>
            ))}
          </tr>
        ))}
        {spines.some(({ undated }) => undated > 0) && (
          <tr>
            <th scope='row'>{UNDATED}</th>
            {spines.map(({ year, undated }) => (
              <td key={year}>{undated}</td>
            ))}
          </tr>
        )}
      </tbody>
    </table>
  </div>
);
