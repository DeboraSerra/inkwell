import { MONTHS } from "@/lib/month-names";
import type { YearLine } from "@/types/stats.type";

// What MonthChart draws, for screen readers.
export const MonthTable = ({ title, lines }: Readonly<{ title: string; lines: YearLine[] }>) => (
  <div className='sr-only'>
    <table>
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope='col'>Month</th>
          {lines.map(({ year }) => (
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
            {lines.map(({ year, counts }) => (
              <td key={year}>{counts[index] ?? "Not yet"}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
