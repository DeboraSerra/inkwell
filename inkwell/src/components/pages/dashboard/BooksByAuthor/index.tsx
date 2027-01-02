import { Frame } from "@/components/common/Frame";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { getAuthorBreakdown } from "@/server/stats/stats.service";
import { notYet, soFar } from "@/lib/year-text";

const TITLE = "Most read authors";
// The fewest reads a full bar stands for, so two reads alone don't fill it.
const MIN_SCALE = 5;
// The share of the track a bar needs for its count to fit inside.
const FITS_COUNT = 0.4;

// Chart 7 (Phase 9b7), after Fable's: a year's authors with 2 or
// more finished reads.
export async function BooksByAuthor({ year, className }: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const current = currentYear(readerDay(user));
  const { authors, more } = await getAuthorBreakdown(user.id, year);
  const top = authors.at(0);
  const scale = Math.max(MIN_SCALE, top?.count ?? 0);
  return (
    <Frame
      title={TITLE}
      className={className}
      action={
        top && (
          <p className='-mt-2 flex flex-col text-end'>
            <span className='text-2xl font-bold text-accent'>{top.name}</span>
            <span className='text-sm text-muted-foreground'>{soFar(year, current)}</span>
          </p>
        )
      }
    >
      {top ? (
        <ol className='flex flex-col gap-2 text-xs'>
          {authors.map(({ name, count }) => {
            const share = count / scale;
            const reads = (
              <span className='shrink-0 px-2 font-medium'>
                {count} reads
              </span>
            );
            return (
              <li key={name} className='flex min-h-9 items-center gap-3'>
                <span className='w-24 shrink-0 wrap-break-word text-muted-foreground @md:w-32'>{name}</span>
                <span className='flex h-9 min-w-0 grow items-center rounded-md bg-muted/50'>
                  <span
                    className='flex h-full items-center justify-end rounded-md border border-anzac-600 bg-anzac-400 text-accent-foreground'
                    style={{ width: `${share * 100}%` }}
                  >
                    {share >= FITS_COUNT && reads}
                  </span>
                  {share < FITS_COUNT && reads}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className='text-sm text-muted-foreground'>No author with 2 or more reads {notYet(year, current)}.</p>
      )}
      {more > 0 && (
        <p className='text-xs text-muted-foreground'>
          and {more} more {more === 1 ? "author" : "authors"}
        </p>
      )}
    </Frame>
  );
}

export const BooksByAuthorSkeleton = ({ className }: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <Skeleton aria-busy='true' className='min-h-64 w-full grow' />
  </Frame>
);
