import type { JournalPage } from "@/types/journal.type";
import Link from "next/link";

// The page after the cover: a line per section, dotted across to its page. The
// cover isn't counted.
export const Contents = ({ pages }: Readonly<{ pages: JournalPage[] }>) => {
  const lines = pages.flatMap(({ section, number, path }, index) =>
    section && number === 1 ? [{ title: section.title, path, place: index }] : [],
  );
  if (lines.length === 0) {
    return <p className='text-center'>The first pages are still being written.</p>;
  }
  return (
    <ol className='mx-auto max-w-md'>
      {lines.map(({ title, path, place }) => (
        <li key={path}>
          <Link href={path} className='group flex min-h-9 items-baseline gap-2 rounded-sm py-1.5 focus-ring'>
            <span className='underline-offset-4 group-hover:underline'>{title}</span>
            <span aria-hidden className='grow border-b border-dotted border-muted-foreground' />
            <span aria-hidden>{place}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
};
