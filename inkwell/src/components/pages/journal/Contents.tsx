import type { JournalPage } from "@/types/journal.type";
import Link from "next/link";
import { CONTENTS_LINE, ContentsLine, contentsLines } from "./ContentsLine";

// The page after the cover: a line per section, dotted across to its page. The
// cover isn't counted. With `of`, a section's own first page: a line for each of the
// others it has.
export const Contents = ({ pages, of }: Readonly<{ pages: JournalPage[]; of?: string }>) => {
  const lines = pages.flatMap(({ section, number, title, path }, index) =>
    section && (of ? section.slug === of && number > 1 : number === 1) ? [{ title: of ? title : section.title, path, place: index }] : [],
  );
  // Only with every section turned off in the settings (F39).
  if (lines.length === 0) {
    return (
      <p className='text-center'>
        Every section is turned off.{" "}
        <Link href='/settings?tab=journal' className='rounded-sm underline underline-offset-4 focus-ring'>
          Choose what your journal has
        </Link>
      </p>
    );
  }
  return (
    <ol className='mx-auto max-w-md' style={contentsLines(lines.length)}>
      {lines.map(({ title, path, place }) => (
        <li key={path}>
          <Link href={path} prefetch={false} className={CONTENTS_LINE}>
            <ContentsLine name={title}>
              <span aria-hidden>{place}</span>
            </ContentsLine>
          </Link>
        </li>
      ))}
    </ol>
  );
};
