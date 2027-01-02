"use client";

import { BookCardMenu } from "@/components/common/BookCardMenu";
import { BookCover } from "@/components/common/BookCover";
import { HeartButton } from "@/components/common/HeartButton";
import { FORMAT_LABELS } from "@/lib/formats";
import { LENGTH_LABELS } from "@/lib/length-labels";
import { TopicsProvider } from "@/components/contexts/TopicsContext";
import { Button } from "@/components/ui/button";
import { UserBookSource } from "@/generated/prisma/enums";
import { dayIn } from "@/server/auth/reader-day.rules";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import { formatPartialDate } from "@/server/library/read-label.rules";
import { shelfPath } from "@/server/library/shelf-filters";
import { LIST_NAMES } from "@/server/library/status.rules";
import type { BookDetails } from "@/types/books.type";
import type { TopicLists } from "@/types/shelf.type";
import { ChevronLeft, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { useBooksContext } from "@/hooks/use-books-context";
import { Editions } from "./Editions";
import { EditReadsDialog } from "./EditReadsDialog";
import { ReadsTimeline } from "./ReadsTimeline";
import { Synopsis } from "./Synopsis";

const SOURCE_LABELS: Record<UserBookSource, string> = {
  [UserBookSource.AMAZON_IMPORT]: "Imported from Amazon",
  [UserBookSource.SEARCH]: "Added by search",
  [UserBookSource.ISBN]: "Added by ISBN",
  [UserBookSource.MANUAL]: "Added by hand",
};

const pagesLabel = (count: number) =>
  count === 1 ? "1 page" : `${count} pages`;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Every detail the book has, in order; an empty one is left out.
function detailRows(book: BookDetails, timeZone: string | null): [string, ReactNode][] {
  const rows: [string, ReactNode | undefined][] = [
    [
      "Formats owned",
      book.formats.map((format) => FORMAT_LABELS[format].title).join(", ") ||
        "Not owned",
    ],
    ["Pages", book.pageCount === null ? undefined : pagesLabel(book.pageCount)],
    [
      "Audiobook length",
      book.audioMinutes === null
        ? undefined
        : formatAudioLength(book.audioMinutes),
    ],
    ["Length", book.lengthCategory && LENGTH_LABELS[book.lengthCategory]],
    ["Published", book.publishedYear],
    ["Publisher", book.publisher],
    ["ISBN", book.isbn13],
    ["Genre", book.genre],
    ["Trope", book.trope],
    [
      "Tags",
      book.tags.length > 0 ? book.tags.map(capitalize).join(", ") : undefined,
    ],
    ["Acquired", book.acquired && formatPartialDate(book.acquired)],
    // When it entered Inkwell, shown only when the acquired date is unknown.
    [
      "Added",
      book.acquired
        ? undefined
        : formatPartialDate({ date: dayIn(timeZone, book.addedAt), precision: "DAY" }),
    ],
    ["Source", SOURCE_LABELS[book.source]],
  ];
  return rows.filter(
    (row): row is [string, ReactNode] =>
      row[1] !== undefined && row[1] !== null && row[1] !== "",
  );
}

// A book's page (9.0): everything about it, with the card's actions. The
// cover, title and actions come first, so a phone shows them above the fold.
export function BookDetailsPage({
  book,
  topics,
}: Readonly<{ book: BookDetails; topics: TopicLists; }>) {
  const router = useRouter();
  const { user, filters, refresh, canGoBack } = useBooksContext();
  // Back to the page that opened the book; with none in this tab (a new tab,
  // a bookmark), to the last shelf as it was left.
  const goBack = () => (canGoBack ? router.back() : router.push(shelfPath(filters.shelf)));
  const [editingReads, setEditingReads] = useState(false);
  // A merge can leave the book in another library entry, whose page this becomes.
  const showEntry = (userBookId: string) => {
    refresh();
    if (userBookId === book.id) router.refresh();
    else router.replace(`/books/${userBookId}`);
  };

  return (
    <TopicsProvider topics={topics}>
      <article className='flex max-w-3xl flex-col gap-6'>
        <Button
          variant='link'
          onClick={goBack}
          className='flex w-fit items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-ring'
        >
          <ChevronLeft size={16} aria-hidden /> Back
        </Button>

        <header className='flex grow justify-between gap-4'>
          <BookCover
            src={book.coverUrl}
            className='h-36 w-24 shrink-0 md:h-48 md:w-32'
            width={128}
            height={192}
          />
          <div className='flex min-w-0 flex-col gap-2 grow'>
            <h1 className='text-2xl font-semibold wrap-break-word'>
              {book.title}
            </h1>
            {book.subtitle && (
              <p className='text-muted-foreground wrap-break-word'>
                {book.subtitle}
              </p>
            )}
            {book.authors.length > 0 && (
              <p className='wrap-break-word'>{book.authors.join("; ")}</p>
            )}
            <p className='text-sm text-muted-foreground'>
              On {LIST_NAMES[book.status]}
            </p>
          </div>
          <div className='flex shrink-0 flex-col items-center gap-1'>
            <BookCardMenu
              book={book}
              onPage={{
                onChanged: () => router.refresh(),
                onRemoved: goBack,
              }}
            />
            <HeartButton book={book} onChanged={() => router.refresh()} />
          </div>
        </header>

        {book.description && <Synopsis text={book.description} />}

        <section
          aria-labelledby='book-details-heading'
          className='flex flex-col gap-2'
        >
          <h2
            id='book-details-heading'
            className='text-lg font-semibold border-b pb-2'
          >
            Details
          </h2>
          <dl className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm'>
            {detailRows(book, user.timeZone).map(([term, value]) => (
              <div key={term} className='contents'>
                <dt className=''>{term}</dt>
                <dd className='text-muted-foreground wrap-break-word'>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <Editions book={book} onChanged={showEntry} />

        <section
          aria-labelledby='book-reads-heading'
          className='flex flex-col gap-2'
        >
          <div className='flex items-baseline justify-between gap-2 border-b pb-2'>
            <h2 id='book-reads-heading' className='text-lg font-semibold'>
              Reads
            </h2>
            {book.reads.length > 0 && (
              <Button
                variant='link'
                className='h-auto px-0'
                aria-label='Edit read dates'
                onClick={() => setEditingReads(true)}
              >
                <Pencil aria-hidden /> Edit
              </Button>
            )}
          </div>
          {book.reads.length > 0 ? (
            <ReadsTimeline reads={book.reads} />
          ) : (
            <p className='text-sm text-muted-foreground'>Not read yet.</p>
          )}
          <EditReadsDialog
            book={book}
            open={editingReads}
            onOpenChange={setEditingReads}
            onSaved={() => {
              refresh();
              router.refresh();
            }}
          />
        </section>
      </article>
    </TopicsProvider>
  );
}
