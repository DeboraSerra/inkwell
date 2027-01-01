import { Frame } from "@/components/common/Frame";
import { TapTooltip } from "@/components/common/TapTooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { getGenreBreakdown } from "@/server/stats/stats.service";
import { Donut } from "../Donut";
import { notYet, soFar } from "@/lib/year-text";

const TITLE = "Most read genres";

// By place, the most read in gold; the last is for "Other".
const COLORS = [
  "var(--color-anzac-600)",
  "var(--foreground)",
  "var(--chart-3)",
  "var(--chart-4)",
];
const OTHER = "var(--chart-5)";

// Chart 6 (Phase 9b6), after Fable's: a year's finished books by genre.
export async function BooksByGenre({
  year,
  className,
}: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const current = currentYear(readerDay(user));
  const { finished, parts, other } = await getGenreBreakdown(user.id, year);
  const top = parts.at(0)?.genre;
  const inOther = other.map((genre) => genre ?? "No genre").join(", ");
  const shown = parts.map(({ genre, count }, place) => ({
    key: genre ? `genre-${place}` : "other",
    name: genre ?? "Other",
    color: genre ? COLORS[place] : OTHER,
    count,
  }));
  return (
    <Frame
      title={TITLE}
      className={className}
      action={
        finished > 0 && (
          <p className='-mt-2 flex flex-col text-end'>
            {top && (
              <span className='text-2xl font-bold text-accent'>{top}</span>
            )}
            <span className='text-sm text-muted-foreground'>{soFar(year, current)}</span>
          </p>
        )
      }
    >
      {finished <= 0 && (
        <p className='text-sm text-muted-foreground'>
          No books finished {notYet(year, current)}.
        </p>
      )}
      <div className='flex grow flex-wrap items-center justify-around gap-x-6 gap-y-4'>
        <div className='relative size-40 shrink-0'>
          <Donut parts={shown} />
        </div>
        {finished > 0 && (
          <ul
            aria-label='Genres'
            className='flex flex-col gap-2 text-right text-sm'
          >
            {shown.map(({ key, name, color }) => (
              <li
                key={key}
                className='grid grid-cols-[1fr_auto] items-center gap-x-2'
              >
                <span
                  aria-hidden
                  className='size-3 rounded-xs'
                  style={{ backgroundColor: color }}
                />
                {key === "other" ? (
                  <TapTooltip
                    label={`Other: ${inOther}`}
                    content={<p className='max-w-xs'>{inOther}</p>}
                    className='focus-ring cursor-help rounded-xs text-right hover:underline underline-offset-4'
                  >
                    {name}
                  </TapTooltip>
                ) : (
                  <span>{name}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Frame>
  );
}

export const BooksByGenreSkeleton = ({
  className,
}: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <Skeleton className='-mt-1 h-12 w-44' />
    <div
      aria-busy='true'
      className='flex grow flex-wrap items-center justify-around gap-x-6 gap-y-4'
    >
      <Skeleton className='size-40 rounded-full' />
      <Skeleton className='h-52 w-36' />
    </div>
  </Frame>
);
