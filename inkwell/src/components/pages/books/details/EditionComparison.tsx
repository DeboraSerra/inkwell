import { BookCover } from "@/components/common/BookCover";
import { editionChanges } from "@/lib/edition-label";
import type { EditionSide } from "@/types/books.type";

const Cover = ({ src }: Readonly<{ src: string }>) => (
  <BookCover src={src || null} className='h-24 w-16' width={64} height={96} />
);

// Two editions side by side, with only the details that aren't the same.
export function EditionComparison({ now, next }: Readonly<{ now: EditionSide; next: EditionSide }>) {
  const changes = editionChanges(now, next);
  return (
    <>
      <table className='w-full table-fixed text-left text-sm'>
        <caption className='sr-only'>What’s different between the two editions</caption>
        <thead>
          <tr className='border-b align-bottom'>
            <td className='w-20' />
            <th scope='col' className='p-1 font-semibold'>
              Now
            </th>
            <th scope='col' className='p-1 font-semibold'>
              New edition
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className='border-b align-top'>
            <th scope='row' className='py-1 font-normal text-muted-foreground'>
              Cover
            </th>
            <td className='p-1'>
              <Cover src={now.coverUrl} />
              {!now.coverUrl && <span className='sr-only'>None</span>}
            </td>
            <td className='p-1'>
              <Cover src={next.coverUrl} />
              {!next.coverUrl && <span className='sr-only'>None</span>}
            </td>
          </tr>
          {changes.map((change) => (
            <tr key={change.label} className='border-b align-top'>
              <th scope='row' className='py-1 font-normal text-muted-foreground'>
                {change.label}
              </th>
              <td className='p-1 wrap-anywhere'>{change.now || "Unknown"}</td>
              <td className='p-1 wrap-anywhere'>{change.next || "Unknown"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {changes.length === 0 && <p className='text-sm text-muted-foreground'>Every other detail is the same.</p>}
    </>
  );
}
