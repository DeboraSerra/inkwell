"use client";

import { BookCardMenu } from "@/components/common/BookCardMenu";
import { BookCover } from "@/components/common/BookCover";
import { HeartButton } from "@/components/common/HeartButton";
import { FORMAT_LABELS } from "@/components/common/formats";
import { TapTooltip } from "@/components/common/TapTooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { useIsMobile } from "@/hooks/use-mobile";
import { readDatesLabel } from "@/server/library/read-label.rules";
import type { ShelfBook } from "@/types/books.type";
import { cn } from "cn";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { useBooksContext } from "../../../context";
import { useShelfSelection } from "../BookShelf/ShelfSelection";
import { refocusShelfIfLost } from "../shelf-focus";
import { BookTitle } from "./BookTitle";
import { ABOVE_CARD_LINK, capitalizeFirstLetter, CardPill, keepOffCardLink } from "./CardPill";

const MAX_TAGS_TO_SHOW = 3;

// The checkbox itself is 24px, the smallest touch target axe accepts inside the
// card's link, but clear: the 16px box is drawn in its middle, with its
// border, fill and focus ring. The margins keep the box where a 16px one sits.
const CHECKBOX = cn(
  "isolate -mx-1 -mb-1 size-6 border-transparent bg-transparent dark:bg-transparent",
  "data-checked:border-transparent data-checked:bg-transparent dark:data-checked:bg-transparent",
  "focus-visible:border-transparent focus-visible:ring-0",
  "before:absolute before:-z-1 before:size-4 before:rounded before:border before:border-input dark:before:bg-input/30",
  "data-checked:before:border-primary data-checked:before:bg-primary dark:data-checked:before:bg-primary",
  "focus-visible:before:border-ring focus-visible:before:ring-3 focus-visible:before:ring-ring/50",
);

// Selection comes from the shelf's selection context, and the actions from
// useBookActions, so a card needs only its book.
export function BookCard({ book }: Readonly<{ book: ShelfBook }>) {
  const { isSelected, atLimit, toggle } = useShelfSelection();
  const selected = isSelected(book.id);
  const readDates = readDatesLabel(book.status, book.latestRead);
  // "Genre (Trope)", or whichever one there is.
  const genreTrope =
    book.genre && book.trope
      ? `${book.genre} (${book.trope})`
      : (book.genre ?? book.trope);
  const { filters, showShelf } = useBooksContext();
  const unique = (list: string[], name: string | null) =>
    name ? [...new Set([...list, name])] : list;
  // Adds the book's genre and trope to the shelf's filters, or searches its tag.
  const filterByTopics = () =>
    showShelf({
      ...filters,
      genres: unique(filters.genres, book.genre),
      tropes: unique(filters.tropes, book.trope),
    });
  const searchTag = (tag: string) => showShelf({ ...filters, search: tag });
  // On phones the pills are plain text, so a tap anywhere on the card opens
  // the book rather than filtering the shelf by a small target.
  const isMobile = useIsMobile();
  // A card that leaves the shelf (moved or deleted) hands focus to a neighbor.
  const item = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const card = item.current;
    return () => refocusShelfIfLost(card);
  }, []);

  return (
    <li
      ref={item}
      // Where focus goes from a removed neighbor (shelf-focus.ts).
      data-shelf-card=''
      // The card is a link to the book's page, so a click anywhere opens it;
      // the checkbox and pills keep their clicks off it (keepOffCardLink), and
      // a tap on a cut-off title shows it in full (BookTitle's TapTooltip).
      className={cn(
        "relative flex min-w-0 items-start gap-2 rounded-lg border p-3 hover:bg-primary/15",
        selected && "border-primary/50 bg-primary/10",
      )}
    >
      <Link
        href={`/books/${book.id}`}
        className='flex min-w-0 flex-1 items-start gap-3'
      >
        {/* Looks 16px, with a 24px touch target (CHECKBOX). */}
        <Checkbox
          aria-label={`Select ${book.title}`}
          checked={selected}
          disabled={atLimit && !selected}
          onCheckedChange={(checked) => toggle(book.id, checked)}
          onClick={keepOffCardLink}
          className={cn(CHECKBOX, ABOVE_CARD_LINK)}
          id={book.id}
        />
        <div className='flex shrink-0 flex-col items-center gap-2'>
          <BookCover
            src={book.coverUrl}
            lazy
            className='h-24 w-16'
            width={64}
            height={96}
          />
          <div className='flex w-full gap-1 items-start'>
            {book.formats.length > 0 && (
              <span className='flex shrink-0 gap-1'>
                {book.formats.map((format) => (
                  <span
                    key={format}
                    title={FORMAT_LABELS[format].title}
                    className='flex items-center gap-1'
                  >
                    {FORMAT_LABELS[format].label}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
        <div className='flex min-w-0 flex-col gap-3 w-full'>
          <div className='flex min-w-0 gap-3 items-start'>
            <BookTitle title={book.title} authors={book.authors} />
          </div>
          {book.pageCount !== null && (
            <span className='text-xs text-muted-foreground'>
              {book.pageCount === 1 ? "1 page" : `${book.pageCount} pages`}
            </span>
          )}
          {readDates && (
            <div className='flex gap-1 items-center flex-wrap'>
              <span className='text-xs [word-spacing:-0.3em]'>Read at: </span>
              <CardPill text={readDates} />
              {book.earlierReads > 0 && (
                <CardPill text={`+${book.earlierReads}`} label='Earlier reads'>
                  <small className='sr-only'>
                    ,{" "}
                    {book.earlierReads === 1
                      ? "1 earlier read"
                      : `${book.earlierReads} earlier reads`}
                  </small>
                </CardPill>
              )}
            </div>
          )}
          {genreTrope && (
            <div>
              <span className='text-xs [word-spacing:-0.3em]'>
                Genre (trope):{" "}
              </span>
              <CardPill
                text={genreTrope}
                action={isMobile ? undefined : "Show books like this"}
                onClick={isMobile ? undefined : filterByTopics}
              />
            </div>
          )}
          {book.tags.length > 0 && (
            <div className='flex gap-1 flex-wrap'>
              <span className='text-xs'>Tags: </span>
              {book.tags.map((tag, i, arr) => {
                const moreThanMax = arr.length > MAX_TAGS_TO_SHOW;
                if (moreThanMax && i === MAX_TAGS_TO_SHOW) {
                  return (
                    <TapTooltip
                      key='more-tags'
                      className={ABOVE_CARD_LINK}
                      content={
                        <p className='max-w-xs'>
                          {book.tags.map(capitalizeFirstLetter).join(", ")}
                        </p>
                      }
                    >
                      <CardPill
                        text={`+${arr.length - MAX_TAGS_TO_SHOW}`}
                        label='More tags'
                      />
                    </TapTooltip>
                  );
                }
                if (moreThanMax && i > MAX_TAGS_TO_SHOW) {
                  return null;
                }
                return (
                  <CardPill
                    key={tag}
                    text={tag}
                    action={isMobile ? undefined : "Search this tag"}
                    onClick={isMobile ? undefined : () => searchTag(tag)}
                    capitalize
                  />
                );
              })}
            </div>
          )}
        </div>
      </Link>
      <div className='flex shrink-0 flex-col items-center gap-1'>
        <BookCardMenu book={book} />
        <HeartButton book={book} />
      </div>
    </li>
  );
}
