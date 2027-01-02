import { Button } from "@/components/ui/button";
import { continuedNumber, groupTitle, reviewOn, shownNumber } from "@/lib/journal-pages";
import type { JournalPage } from "@/types/journal.type";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { MouseEvent } from "react";

// What a link says, and its whole name for screen readers. Two whole titles don't
// fit side by side on a phone, so from another page of its section a numbered one
// is "Page 1", which would otherwise have the opened page's own title, and from
// another section it's only the section's name. The trope challenges do the same among
// themselves, though each has a name of its own, and so do the bingos; going back to them
// from another page only says "Trope challenges" (asked by the user). The reviews are named
// after their books, which are too long for these, so they're "Page 2" too (asked by the user).
const namesOf = (page: JournalPage, current: JournalPage, isBack = false) => {
  const isSameSection = page.section?.slug === current.section?.slug;
  const review = reviewOn(page);
  if (review) {
    const text = isSameSection ? `Page ${page.number}` : (page.section?.title ?? page.title);
    return { text, name: `${text}, ${review.title}` };
  }
  if (isSameSection && (continuedNumber(page) || continuedNumber(current))) {
    const text = `Page ${page.number}`;
    return { text, name: `${page.section?.title}, page ${page.number}` };
  }
  if (continuedNumber(page)) return { text: page.section?.title ?? page.title, name: page.title };
  const number = shownNumber(page);
  const together = groupTitle(page);
  const isSameGroup = isSameSection && together !== undefined && together === groupTitle(current);
  if (isBack && together && !isSameGroup) return { text: together, name: `${together}, page ${number}` };
  const name = number ? `${page.title}, page ${number}` : page.title;
  return { text: isSameGroup ? `Page ${number}` : page.title, name };
};

// Always on one line: on a phone, a second one would be behind the tab bar.
export const PageLinks = ({
  current,
  previous,
  next,
  onOpen,
}: Readonly<{
  current: JournalPage;
  previous?: JournalPage;
  next?: JournalPage;
  onOpen: (event: MouseEvent, path: string) => void;
}>) =>
  (previous || next) && (
    <nav aria-label='Pages' className='flex justify-between gap-2'>
      {previous && (
        <Button
          variant='ghost'
          size='sm'
          aria-label={`Previous: ${namesOf(previous, current, true).name}`}
          nativeButton={false}
          render={<Link href={previous.path} scroll={false} />}
          onClick={(event) => onOpen(event, previous.path)}
          className='min-w-0 shrink @max-xs:px-1'
        >
          <ChevronLeft aria-hidden />
          <span className='truncate'>{namesOf(previous, current, true).text}</span>
        </Button>
      )}
      {next && (
        <Button
          variant='ghost'
          size='sm'
          aria-label={`Next: ${namesOf(next, current).name}`}
          nativeButton={false}
          render={<Link href={next.path} scroll={false} />}
          onClick={(event) => onOpen(event, next.path)}
          className='ml-auto min-w-0 shrink @max-xs:px-1'
        >
          <span className='truncate'>{namesOf(next, current).text}</span>
          <ChevronRight aria-hidden />
        </Button>
      )}
    </nav>
  );
