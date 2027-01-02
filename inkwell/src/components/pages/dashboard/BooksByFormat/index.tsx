import { Frame } from "@/components/common/Frame";
import { FORMAT_LABELS } from "@/lib/formats";
import { Skeleton } from "@/components/ui/skeleton";
import { BookFormat } from "@/generated/prisma/enums";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { getFormatBreakdown } from "@/server/stats/stats.service";
import { Donut } from "../Donut";
import { notYet } from "@/lib/year-text";

const TITLE = "Books finished by format";

// Each format keeps its color, whichever others there are and in both themes, so
// not --chart-1 and --chart-2, which swap the gold. Only navy turns to cream.
const COLORS: Record<BookFormat, string> = {
  [BookFormat.EBOOK]: "var(--chart-3)",
  [BookFormat.AUDIO]: "var(--foreground)",
  [BookFormat.PHYSICAL]: "var(--color-anzac-600)",
};
const NOT_OWNED = "var(--chart-5)";

// Chart 5 (Phase 9b5): a year's finished books by format.
export async function BooksByFormat({
  year,
  className,
}: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const current = currentYear(readerDay(user));
  const { finished, parts } = await getFormatBreakdown(user.id, year);
  const counted = parts.reduce((sum, { count }) => sum + count, 0);
  const shown = parts.map(({ format, count }) => ({
    key: format ?? "none",
    name: format ? FORMAT_LABELS[format].title : "Not owned",
    icon: format && FORMAT_LABELS[format].label,
    color: format ? COLORS[format] : NOT_OWNED,
    count,
  }));
  return (
    <Frame
      title={TITLE}
      info={
        counted > finished && <p>A book with several formats counts in each.</p>
      }
      className={className}
    >
      <div className='flex grow flex-wrap items-center justify-center gap-x-8 gap-y-4'>
        <div className='relative flex size-40 shrink-0 items-center justify-center'>
          <Donut
            parts={shown.map(({ key, name, color, count }) => ({
              key,
              name,
              color,
              count,
            }))}
          />
          <p className='flex flex-col items-center'>
            <span className='text-3xl font-semibold'>{finished}</span>
            <span className='text-sm text-muted-foreground'>
              {finished === 1 ? "book" : "books"}
            </span>
          </p>
        </div>
        {finished > 0 ? (
          <ul
            aria-label='Formats'
            className='flex min-w-40 flex-col gap-2 text-sm'
          >
            {shown.map(({ key, name, icon, color }) => (
              <li key={key} className='flex items-center gap-2'>
                <span
                  aria-hidden
                  className='size-3 shrink-0 rounded-xs'
                  style={{ backgroundColor: color }}
                />
                <span className='flex grow items-center gap-1.5'>
                  {name}
                  <span aria-hidden className='text-muted-foreground'>
                    {icon}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-sm text-muted-foreground'>
            No books finished {notYet(year, current)}.
          </p>
        )}
      </div>
    </Frame>
  );
}

export const BooksByFormatSkeleton = ({
  className,
}: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <div
      aria-busy='true'
      className='flex grow flex-wrap items-center justify-center gap-x-8 gap-y-4'
    >
      <Skeleton className='size-40 rounded-full' />
      <Skeleton className='h-20 w-40' />
    </div>
  </Frame>
);
