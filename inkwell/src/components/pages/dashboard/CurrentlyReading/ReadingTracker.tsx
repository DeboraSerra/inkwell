"use client";

import { TrackProgress } from "@/components/common/FormFields/TrackProgress";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { keepOrder } from "@/lib/keep-order";
import type { ReadingNowBook, ReadingStreak } from "@/types/stats.type";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AddBook } from "./AddBook";
import { PickBook } from "./PickBook";
import { Streak } from "./Streak";
import { StreakMenu } from "./StreakMenu";

// The carousel is wider than a slide by only the edges of the books either
// side, so one whole cover shows at a time. On a phone it can be squeezed, so
// a slide is a share of it, or the edges would be the first thing lost.
const SLIDE =
  "w-[72%] max-w-22 basis-auto pl-0.5 max-[359px]:w-16 sm:w-30 sm:max-w-none";

// The dashboard's reading card, after Fable's: the streak and the day's button
// on the left, the books on the right, and the form under both. The book in
// the middle of the carousel is the one the button acts on; the last slide
// adds a book, and is the only one when nothing is being read. Tab stops at the
// active slide alone and the arrow keys change it: tabbing through every cover
// would pick each one on the way back to the button.
export function ReadingTracker({
  books: latest,
  streak,
  firstYear,
}: Readonly<{
  books: ReadingNowBook[];
  streak: ReadingStreak;
  firstYear: number;
}>) {
  // Marking a book as read can give it its first start date, which the books are
  // ordered by. They stay in place meanwhile; the next visit orders them again.
  const [given, setGiven] = useState(latest);
  const [books, setBooks] = useState(latest);
  if (given !== latest) {
    setGiven(latest);
    setBooks(keepOrder(books, latest));
  }
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);
  // Missing on the "Add a book" slide.
  const picked = books.at(active);
  // The book in the middle, to stay on it when one is added or leaves, and the
  // books as last placed. One just added is followed to its place.
  const following = useRef<string>(undefined);
  const placed = useRef(books);

  // Before the carousel notices its slides changed, which keeps the index.
  useLayoutEffect(() => {
    placed.current = books;
    if (!api) return;
    const index = books.findIndex(({ id }) => id === following.current);
    if (index >= 0 && index !== api.selectedScrollSnap())
      api.scrollTo(index, true);
    else following.current = books.at(api.selectedScrollSnap())?.id;
  }, [api, books]);

  useEffect(() => {
    if (!api) return;
    // Also when a book leaves the list, which moves the others along.
    const follow = () => {
      const index = api.selectedScrollSnap();
      setActive(index);
      following.current = placed.current.at(index)?.id;
      // Only the active slide can be tabbed to, so the focus moves along with it.
      if (!api.containerNode().contains(document.activeElement)) return;
      api
        .slideNodes()
        [index]?.querySelector<HTMLElement>("button, a")
        ?.focus({ preventScroll: true });
    };
    api.on("select", follow).on("reInit", follow);
    return () => {
      api.off("select", follow).off("reInit", follow);
    };
  }, [api]);

  return (
    <TrackProgress book={picked}>
      {({ button, form }) => (
        <>
          <div className='flex @max-2xs:flex-wrap @max-2xs:justify-center gap-2 md:gap-4'>
            <div className='flex grow flex-col items-start @max-2xs:items-center gap-3'>
              <Streak streak={streak} />
              <div className='flex min-h-7 items-center gap-1'>
                {button}
                <StreakMenu days={streak.days} firstYear={firstYear} />
              </div>
            </div>
            <Carousel
              aria-label='Books'
              setApi={setApi}
              // Every slide can come to the middle, the first and last too.
              opts={{ align: "center", containScroll: false }}
              className='w-36 min-w-0 sm:w-48'
            >
              <CarouselContent className='ml-0'>
                {books.map((book, index) => (
                  <CarouselItem key={book.id} className={SLIDE}>
                    <PickBook
                      book={book}
                      picked={index === active}
                      onPick={() => api?.scrollTo(index)}
                    />
                  </CarouselItem>
                ))}
                <CarouselItem className={SLIDE}>
                  <AddBook
                    active={active === books.length}
                    onAdded={(bookId) => {
                      following.current = bookId;
                    }}
                  />
                </CarouselItem>
              </CarouselContent>
            </Carousel>
          </div>
          {form}
        </>
      )}
    </TrackProgress>
  );
}
