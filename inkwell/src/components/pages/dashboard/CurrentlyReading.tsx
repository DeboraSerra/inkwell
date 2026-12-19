import { BookCover } from "@/components/common/BookCover";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/server/auth/auth.guard";
import { shelfPath } from "@/server/library/shelf-filters";
import { listCurrentlyReading } from "@/server/stats/stats.service";
import Link from "next/link";
import type { ReactNode } from "react";

const LINK = "rounded-sm text-sm underline underline-offset-4 hover:text-foreground focus-ring";

const Frame = ({ children }: Readonly<{ children: ReactNode }>) => (
  <section aria-labelledby='reading-now-title' className='flex h-full flex-col gap-3 rounded-lg border p-4'>
    {children}
  </section>
);

// A Server Component, so its query doesn't hold up the rest of the dashboard
// (Dashboard wraps it in Suspense, with ReadingNowSkeleton meanwhile).
export async function CurrentlyReading() {
  const user = await requireUser();
  const { books, total } = await listCurrentlyReading(user.id);

  return (
    <Frame>
      <div className='flex items-baseline justify-between gap-2'>
        <h2 id='reading-now-title' className='text-lg font-semibold'>
          Currently reading
        </h2>
        {total > 0 && (
          <Link href={shelfPath("reading")} className={LINK}>
            See all{total > books.length ? ` ${total}` : ""}
          </Link>
        )}
      </div>
      {books.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          You&apos;re not reading anything right now.{" "}
          <Link href={shelfPath("tbr")} className={LINK}>
            Pick your next book from your TBR
          </Link>
          .
        </p>
      ) : (
        <ul className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
          {books.map((book) => (
            <li key={book.id}>
              <Link href={`/books/${book.id}`} className='flex gap-3 rounded-md p-2 hover:bg-muted focus-ring'>
                <BookCover src={book.coverUrl} className='h-24 w-16' width={64} height={96} />
                <div className='flex min-w-0 flex-col gap-1'>
                  <span className='line-clamp-2 font-medium'>{book.title}</span>
                  {book.authors.length > 0 && (
                    <span className='truncate text-sm text-muted-foreground'>{book.authors.join(", ")}</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}

export const ReadingNowSkeleton = () => (
  <Frame>
    <h2 id='reading-now-title' className='text-lg font-semibold'>
      Currently reading
    </h2>
    <div className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3' aria-busy='true'>
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className='h-28' />
      ))}
    </div>
  </Frame>
);
