import { Frame } from "@/components/common/Frame";
import { MissingPages } from "@/components/common/MissingPages";
import { Skeleton } from "@/components/ui/skeleton";
import { notYet, soFar } from "@/lib/year-text";
import { requireUser } from "@/server/auth/auth.guard";
import { getPageTotal } from "@/server/stats/stats.service";

const TITLE = "Total pages";

// The pages of a year's finished books (Phase 10.0c).
export async function TotalPages({
  year,
  className,
}: Readonly<{ year: number; className?: string }>) {
  const user = await requireUser();
  const { finished, pages, missing } = await getPageTotal(user.id, year);
  return (
    <Frame
      title={TITLE}
      className={className}
      action={missing.length > 0 ? <MissingPages books={missing} /> : undefined}
    >
      {pages >= 0 && (
        <p className='flex flex-wrap items-baseline gap-x-2'>
          <span className='text-3xl font-semibold'>
            {pages.toLocaleString("en-US")} {pages === 1 ? "page" : "pages"}
          </span>{" "}
          <span className='text-sm text-muted-foreground'>{soFar(year)}</span>
        </p>
      )}
      {finished === 0 && (
        <p className='text-sm text-muted-foreground'>
          No books finished {notYet(year)}.
        </p>
      )}
    </Frame>
  );
}

export const TotalPagesSkeleton = ({
  className,
}: Readonly<{ className?: string }>) => (
  <Frame title={TITLE} className={className}>
    <Skeleton aria-busy='true' className='h-9 w-48' />
  </Frame>
);
