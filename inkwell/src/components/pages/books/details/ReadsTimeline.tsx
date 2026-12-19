import { readTimelineEntry } from "@/server/library/read-label.rules";
import type { BookDetails } from "@/types/books.type";
import { cn } from "cn";

// The badge's colour by how the read ended; the current read stands out.
const BADGE_STYLES: Record<string, string> = {
  Reading: "border-primary bg-primary text-primary-foreground",
  Finished: "border-border bg-muted text-foreground",
  DNF: "border-border text-muted-foreground",
};

// Every read of the book, latest first, on a line down the left: a dot and a
// badge for how it went, the dates written out, and how long it took when
// both days are known.
export function ReadsTimeline({
  reads,
}: Readonly<{ reads: BookDetails["reads"] }>) {
  return (
    <ol className='flex flex-col'>
      {reads.map((read, index) => {
        const { badge, dates, duration } = readTimelineEntry(read);
        const last = index === reads.length - 1;
        return (
          <li key={read.id} className='relative flex gap-3 pb-4 pl-6 last:pb-0'>
            {/* The line joining this read to the next, and its dot. */}
            {!last && (
              <span
                aria-hidden
                className='absolute top-3 bottom-0 left-1.25 w-px bg-border'
              />
            )}
            <span
              aria-hidden
              className={cn(
                "absolute top-1.5 left-0 size-2.75 rounded-full border-2 bg-background",
                badge === "Reading"
                  ? "border-primary"
                  : "border-muted-foreground/60",
              )}
            />
            {badge !== "Finished" ? (
              <span
                className={cn(
                  "h-fit shrink-0 rounded-full border px-2 py-0.5 text-center text-xs font-medium",
                  BADGE_STYLES[badge],
                )}
              >
                {badge}
              </span>
            ) : null}
            <span className='flex min-w-0 flex-col text-sm'>
              <span className='wrap-break-word'>
                {dates ?? (
                  <span className='text-muted-foreground'>No dates</span>
                )}
              </span>
              {duration && (
                <span className='text-xs text-muted-foreground'>
                  {duration}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
