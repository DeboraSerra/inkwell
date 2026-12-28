import { Button } from "@/components/ui/button";
import type { JournalPage } from "@/types/journal.type";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { MouseEvent } from "react";

export const PageLinks = ({
  previous,
  next,
  onOpen,
}: Readonly<{
  previous?: JournalPage;
  next?: JournalPage;
  onOpen: (event: MouseEvent, path: string) => void;
}>) =>
  (previous || next) && (
    <nav aria-label='Pages' className=' flex flex-wrap justify-between gap-2'>
      {previous && (
        <Button
          variant='ghost'
          size='sm'
          aria-label={`Previous: ${previous.title}`}
          nativeButton={false}
          render={<Link href={previous.path} scroll={false} />}
          onClick={(event) => onOpen(event, previous.path)}
        >
          <ChevronLeft aria-hidden />
          {previous.title}
        </Button>
      )}
      {next && (
        <Button
          variant='ghost'
          size='sm'
          aria-label={`Next: ${next.title}`}
          nativeButton={false}
          render={<Link href={next.path} scroll={false} />}
          onClick={(event) => onOpen(event, next.path)}
          className='ml-auto'
        >
          {next.title}
          <ChevronRight aria-hidden />
        </Button>
      )}
    </nav>
  );
