import type { JournalPage } from "@/types/journal.type";
import Link from "next/link";
import { CONTENTS_LINE, ContentsLine } from "./ContentsLine";

// The page after the cover: a line per section, dotted across to its page. The
// cover isn't counted.
export const Contents = ({ pages }: Readonly<{ pages: JournalPage[] }>) => {
  const lines = pages.flatMap(({ section, number, path }, index) =>
    section && number === 1 ? [{ title: section.title, path, place: index }] : [],
  );
  return (
    <ol className='mx-auto max-w-md'>
      {lines.map(({ title, path, place }) => (
        <li key={path}>
          <Link href={path} className={CONTENTS_LINE}>
            <ContentsLine name={title}>
              <span aria-hidden>{place}</span>
            </ContentsLine>
          </Link>
        </li>
      ))}
    </ol>
  );
};
