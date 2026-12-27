import { BookCover } from "@/components/common/BookCover";
import { FORMAT_LABELS } from "@/components/common/formats";
import { LENGTH_LABELS } from "@/components/common/length-labels";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import type { PickedBook } from "@/types/librarian.type";
import Link from "next/link";

// What's known of the book, in order; the rest is left out.
function facts(book: PickedBook): [string, string][] {
  const length = [
    book.lengthCategory && LENGTH_LABELS[book.lengthCategory],
    book.pageCount && `${book.pageCount} pages`,
    book.audioMinutes && formatAudioLength(book.audioMinutes),
  ];
  const rows: [string, string | null][] = [
    ["Genre", book.genre],
    ["Trope", book.trope],
    ["Length", length.filter(Boolean).join(", ")],
    ["Formats", book.formats.map((format) => FORMAT_LABELS[format].title).join(", ")],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

// The book the Librarian picked.
export const PickedBookCard = ({ book }: Readonly<{ book: PickedBook }>) => (
  <div className='flex gap-4'>
    <BookCover src={book.coverUrl} className='h-36 w-24 sm:h-48 sm:w-32 md:h-60 md:w-40' width={160} height={240} />
    <div className='flex min-w-0 flex-col gap-3'>
      <div>
        <h3 className='text-xl font-semibold wrap-break-word'>
          <Link href={`/books/${book.id}`} className='rounded-sm underline-offset-4 hover:underline focus-ring'>
            {book.title}
          </Link>
        </h3>
        {book.authors.length > 0 && <p className='wrap-break-word text-muted-foreground'>{book.authors.join("; ")}</p>}
      </div>
      <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
        {facts(book).map(([name, value]) => (
          <div key={name} className='contents'>
            <dt className='text-muted-foreground'>{name}</dt>
            <dd className='wrap-break-word'>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  </div>
);
