import { TALL_SHELVES, WIDE_SHELVES } from "@/lib/bookshelves";
import { TALL_JOURNAL, WIDE_JOURNAL } from "@/lib/journal-places";
import { TALL_NIGHT, WIDE_NIGHT } from "@/lib/night-scenes";
import type { PublicBook } from "@/types/welcome.type";
import { getImageProps } from "next/image";
import { Books } from "./Books";
import { Journal } from "./Journal";
import { Night } from "./Night";

const shared = { alt: "A library at night: wooden bookcases, and the moon in an arched window", loading: "eager", fetchPriority: "high" } as const;

// The library of the public home page (F32a), with some of the catalog's books on its shelves and a journal by its window. It always
// fills the window, and what doesn't fit is below, or past both sides on a computer. A
// tall window has a room of its own, with the shelves under the window.
export const Library = ({ books }: Readonly<{ books: PublicBook[] }>) => {
  const wide = getImageProps({ ...shared, src: "/assets/library/objects.jpg", width: 2400, height: 1500, sizes: "max(100vw, 160svh)" }).props;
  const tall = getImageProps({ ...shared, src: "/assets/library/shelves-tall.jpg", width: 1170, height: 2532, sizes: "100vw" }).props;
  return (
    <div className='flex justify-center overflow-x-clip'>
      <div className='relative w-[max(100%,160svh)] shrink-0 [@media(max-aspect-ratio:4/5)]:w-full'>
        <picture>
          <source media='(max-aspect-ratio: 4/5)' srcSet={tall.srcSet} sizes={tall.sizes} width={tall.width} height={tall.height} />
          <img {...wide} alt={shared.alt} className='h-auto w-full' />
        </picture>
        <Night scene={WIDE_NIGHT} className='[@media(max-aspect-ratio:4/5)]:hidden' />
        <Books room={WIDE_SHELVES} books={books} className='[@media(max-aspect-ratio:4/5)]:hidden' />
        <Journal place={WIDE_JOURNAL} className='[@media(max-aspect-ratio:4/5)]:hidden' />
        <Night scene={TALL_NIGHT} className='hidden [@media(max-aspect-ratio:4/5)]:block' />
        <Books room={TALL_SHELVES} books={books} className='hidden [@media(max-aspect-ratio:4/5)]:block' />
        <Journal place={TALL_JOURNAL} className='hidden [@media(max-aspect-ratio:4/5)]:block' />
      </div>
    </div>
  );
};
