"use client";

import { Button } from "@/components/ui/button";
import type { SeriesDialogState, TrackedSeries } from "@/types/series.type";
import { Edit, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { BringSeries } from "./BringSeries";
import { RemoveSeriesDialog } from "./RemoveSeriesDialog";
import { SeriesBooksDialog } from "./SeriesBooksDialog";
import { SeriesDialog } from "./SeriesDialog";
import { Squares } from "./Squares";

// The series a reader tracks this year (11d1), drawn like the user's paper page:
// the name, then a square for each book. On a phone the squares are under the
// name. New ones go at the end, so only the last page adds them.
export const SeriesTracker = ({
  year,
  page,
  series,
  isLast,
  unfinished = 0,
  isPast = false,
}: Readonly<{
  year: number;
  page: number;
  series: TrackedSeries[];
  isLast: boolean;
  // How many the year before left unfinished, for an empty tracker.
  unfinished?: number;
  // A year that's over is only to look at.
  isPast?: boolean;
}>) => {
  const [dialog, setDialog] = useState<SeriesDialogState>();
  const opener = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const close = () => setDialog(undefined);
  // A removed series takes its button with it.
  const finalFocus = () =>
    (opener.current?.isConnected ? opener.current : addButton.current) ?? true;
  const open = (button: HTMLElement, state: SeriesDialogState) => {
    opener.current = button;
    setDialog(state);
  };

  return (
    <>
      {series.length === 0 && (
        <p className='mb-4 text-center'>
          Which series are you following this year?
        </p>
      )}
      <ul ref={list} tabIndex={-1} aria-label={`Series in ${year}`} className='outline-none'>
        {series.map((one) => (
          <li
            key={one.id}
            className='series-gap flex flex-col gap-x-2 @4xl:flex-row @4xl:items-start @4xl:justify-between'
          >
            {isPast ? (
              <span className='mb-0.5 line-clamp-1 min-w-0 self-start md:mb-0 @4xl:line-clamp-2'>
                <span className='highlighter box-decoration-clone'>{one.name}</span>
              </span>
            ) : (
              <button
                type='button'
                aria-label={`Edit ${one.name}`}
                onClick={(event) =>
                  open(event.currentTarget, { kind: "edit", series: one })
                }
                className='group flex min-w-0 cursor-pointer items-center gap-1.5 self-start rounded-sm text-left focus-ring'
              >
                <span className='line-clamp-1 underline-offset-4 group-hover:underline @4xl:line-clamp-2 mb-0.5 md:mb-0'>
                  <span className='highlighter box-decoration-clone'>
                    {one.name}
                  </span>
                </span>
                <Edit
                  size={14}
                  aria-hidden
                  className='shrink-0 text-muted-foreground'
                />
              </button>
            )}
            <Squares
              series={one}
              onChoose={
                isPast
                  ? undefined
                  : (button) => open(button, { kind: "books", series: one })
              }
            />
          </li>
        ))}
      </ul>
      {series.length === 0 && unfinished > 0 && (
        <BringSeries
          year={year}
          count={unfinished}
          onDone={() => list.current?.focus()}
        />
      )}
      {isLast && !isPast && (
        <Button
          ref={addButton}
          type='button'
          variant='ghost'
          onClick={(event) => open(event.currentTarget, { kind: "add" })}
          className='mx-auto flex text-xl'
        >
          <Plus size={16} aria-hidden />
          Add a series
        </Button>
      )}
      {(dialog?.kind === "add" || dialog?.kind === "edit") && (
        <SeriesDialog
          year={year}
          page={page}
          series={dialog.kind === "edit" ? dialog.series : undefined}
          onClose={close}
          onRemove={(one) => setDialog({ kind: "remove", series: one })}
          finalFocus={finalFocus}
        />
      )}
      {dialog?.kind === "books" && (
        <SeriesBooksDialog
          year={year}
          page={page}
          series={dialog.series}
          onClose={close}
          finalFocus={finalFocus}
        />
      )}
      {dialog?.kind === "remove" && (
        <RemoveSeriesDialog
          series={dialog.series}
          onClose={close}
          finalFocus={finalFocus}
        />
      )}
    </>
  );
};
