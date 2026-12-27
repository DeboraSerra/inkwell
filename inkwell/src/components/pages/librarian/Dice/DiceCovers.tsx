import { BookCover } from "@/components/common/BookCover";
import { prefersStill } from "@/components/common/prefers-still";
import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import type { ListedBook } from "@/types/books.type";
import { cn } from "cn";
import { useEffect, useState } from "react";

// The books on the die, as a carousel of covers with their numbers. It moves
// by as many covers as fit, and to the one rolled.
export function DiceCovers({ books, landedOn }: Readonly<{ books: ListedBook[]; landedOn?: number }>) {
  const [api, setApi] = useState<CarouselApi>();

  useEffect(() => {
    if (!api || landedOn === undefined) return;
    // Each stop shows several covers, so find the one with this book.
    const stop = api.internalEngine().slideRegistry.findIndex((slides) => slides.includes(landedOn - 1));
    if (stop >= 0) api.scrollTo(stop, prefersStill());
  }, [api, landedOn]);

  return (
    <Carousel
      aria-label='Books on the die'
      setApi={setApi}
      opts={{ align: "start", slidesToScroll: "auto" }}
      className='flex min-w-0 items-center gap-2'
    >
      <CarouselContent className='-ml-1'>
        {books.map((book, index) => (
          <CarouselItem
            key={book.id}
            aria-label={`${index + 1}, ${book.title}`}
            title={book.title}
            className='basis-auto pl-1'
          >
            <div
              className={cn(
                "relative rounded-md border-2 p-0.5",
                landedOn === index + 1 ? "border-primary" : "border-transparent",
              )}
            >
              <BookCover src={book.coverUrl} title={book.title} className='h-24 w-16' width={64} height={96} />
              <span
                aria-hidden
                className='absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-2 py-0.5 text-xs font-semibold text-white'
              >
                {index + 1}
              </span>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}
