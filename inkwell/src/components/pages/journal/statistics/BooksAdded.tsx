"use client";

import { BookFormat } from "@/generated/prisma/enums";
import { SHELF_FORMATS, addedShelves } from "@/lib/added-spines";
import { FORMAT_LABELS } from "@/lib/formats";
import type { AddedYear } from "@/types/stats.type";
import { cn } from "cn";
import { useState } from "react";

const COLORS: Record<BookFormat, string> = {
  [BookFormat.EBOOK]: "var(--chart-3)",
  [BookFormat.PHYSICAL]: "var(--color-anzac-400)",
  [BookFormat.AUDIO]: "var(--foreground)",
};
// Percentages of the shelf's, uneven as books' are.
const HEIGHTS = [90, 100, 82, 94, 78, 97, 86];

// "1 ebook", "10 physical".
const counted = (format: BookFormat, count: number) =>
  `${FORMAT_LABELS[format].title.toLowerCase()}${count === 1 || format === BookFormat.PHYSICAL ? "" : "s"}`;

// The books the reader got each year (11i3): a shelf for the notebook's year and for up to
// four before it, with their spines in the color of each format.
// Pointing at a format in the key shows its books alone, as the bookcase does with a year,
// and at its books on a shelf, how many they are.
export const BooksAdded = ({
  year: own,
  years,
}: Readonly<{ year: number; years: AddedYear[] }>) => {
  const [lit, setLit] = useState<BookFormat | null>(null);
  const [pointed, setPointed] = useState<{
    year: number;
    format: BookFormat;
  } | null>(null);
  const { perSpine, places, shelves } = addedShelves(years);
  const width = `min(0.75rem, 100% / ${places})`;
  const formats = SHELF_FORMATS.filter((format) =>
    years.some((one) => one.formats[format] > 0),
  );
  if (formats.length === 0) {
    return (
      <p className='text-center text-lg text-muted-foreground'>
        No books added yet.
      </p>
    );
  }
  return (
    <div className='flex h-[calc(27.5rem+var(--page-extra))] flex-col gap-2 @4xl:h-[calc(28rem+var(--page-extra))]'>
      <ul
        aria-label='Years'
        // As tall as its shelves can be, so the key stays under them.
        style={{ maxHeight: `${shelves.length * 7.5}rem` }}
        className='flex min-h-0 grow flex-col gap-2'
      >
        {shelves.map(({ year, total, groups }, index) => (
          <li key={year} className='flex min-h-0 flex-1 flex-col'>
            <div
              aria-hidden
              className='flex min-h-0 grow items-end border-b-4 border-(--shelf)'
            >
              {groups.map(({ format, spines }, group) => (
                <span
                  key={format}
                  data-format={format}
                  style={{ width: `calc(${spines} * ${width})` }}
                  onPointerEnter={({ pointerType }) =>
                    setPointed((now) =>
                      pointerType !== "mouse" &&
                      now?.year === year &&
                      now.format === format
                        ? null
                        : { year, format },
                    )
                  }
                  // A tap's stays until the next one.
                  onPointerLeave={({ pointerType }) =>
                    pointerType === "mouse" && setPointed(null)
                  }
                  className={cn(
                    "flex h-full shrink-0 items-end transition-opacity motion-reduce:transition-none",
                    lit !== null && lit !== format && "opacity-40",
                  )}
                >
                  {Array.from({ length: spines }, (_, place) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: a spine is only its place.
                      key={place}
                      style={{
                        height: `${HEIGHTS[(place + index + group * 3) % HEIGHTS.length]}%`,
                        backgroundColor: COLORS[format],
                      }}
                      className='flex-1 rounded-t-[1px] border-r border-background'
                    />
                  ))}
                </span>
              ))}
            </div>
            <p
              className={cn(
                "flex justify-between text-lg leading-5 @4xl:text-xl @4xl:leading-6",
                year === own && "font-bold",
              )}
            >
              <span>{year}</span>
              {groups
                .filter(({ format }) => pointed?.year === year && pointed.format === format)
                .map(({ format, count }) => (
                  <span key={format} aria-hidden className='font-normal'>
                    {count.toLocaleString("en-US")} {counted(format, count)}
                  </span>
                ))}
              <span>
                {total.toLocaleString("en-US")}
                <span className='sr-only'>
                  {total === 1 ? " book" : " books"}
                  {groups
                    .map(({ format, count }) => `. ${FORMAT_LABELS[format].title}: ${count}`)
                    .join("")}
                </span>
              </span>
            </p>
          </li>
        ))}
      </ul>
      <div className='text-center text-base leading-5 @4xl:text-lg @4xl:leading-6'>
        <ul aria-label='Formats' className='flex justify-center gap-x-4'>
          {formats.map((format) => (
            <li
              key={format}
              // A touch would leave it lit.
              onPointerEnter={({ pointerType }) =>
                pointerType === "mouse" && setLit(format)
              }
              onPointerLeave={() => setLit(null)}
              className='flex items-center gap-1.5'
            >
              <span
                aria-hidden
                className='h-4 w-2.5 rounded-xs'
                style={{ backgroundColor: COLORS[format] }}
              />
              {FORMAT_LABELS[format].title}
            </li>
          ))}
        </ul>
        {perSpine > 1 && (
          <p aria-hidden className='text-muted-foreground'>
            Each spine is {perSpine} books.
          </p>
        )}
      </div>
    </div>
  );
};
