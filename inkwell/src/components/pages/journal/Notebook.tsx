"use client";

import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { usePageTurn } from "@/hooks/use-page-turn";
import { continuedNumber, openPage } from "@/lib/journal-pages";
import type {
  JournalPage,
  NotebookSheet,
  OpenNotebook,
} from "@/types/journal.type";
import { cn } from "cn";
import { type MouseEvent, type ReactNode, useState } from "react";
import { Corner } from "./Corner";
import { Cover } from "./Cover";
import { Leaf } from "./Leaf";
import { PageLinks } from "./PageLinks";
import { PageYear } from "./PageYear";
import { Paper } from "./Paper";

// A year's notebook: its cover, alone, or two pages side by side where there's
// room for them (56rem), the contents beside the inside of the cover, and only the opened one where there isn't (11a3). CSS
// chooses, so nothing moves on loading, and the page stays the same when the
// window changes. While a page turns, the notebook shows what's under it.
export const Notebook = ({
  notebook,
}: Readonly<{ notebook: OpenNotebook }>) => {
  const { frame, stage, leaf, at, turn, loaded, follow, corner, swipe } =
    usePageTurn(notebook);
  const [formPlace, setFormPlace] = useState<HTMLElement | null>(null);
  const { year, pages, contents, coverMessage = null } = loaded;
  const opened = openPage(pages, at);
  if (!opened) return null;
  const { page: current, previous, next, spread, besideSpread } = opened;
  // By address: each page that arrives brings new copies of them all, and a turn
  // keeps those it started with.
  const isContents = (page?: JournalPage) => page?.path === pages[1].path;

  const sheets: NotebookSheet[] = [];
  if (turn) {
    const { lower, upper, isWide } = turn;
    // With no left page, it's the inside of the cover that is seen there.
    if (isWide && lower.left)
      sheets.push({ page: lower.left, isLeft: true, role: "shown" });
    sheets.push({ page: lower.right, isLeft: false, role: "front" });
    if (!isWide || upper.left)
      sheets.push({
        page: isWide ? upper.left : undefined,
        isLeft: true,
        role: "back",
      });
    sheets.push({ page: upper.right, isLeft: false, role: "shown" });
  } else if (current.isCover) {
    sheets.push({ page: current, isLeft: false, role: "shown" });
  } else {
    if (spread.left)
      sheets.push({
        page: spread.left,
        isLeft: true,
        role: spread.left === current ? "shown" : "beside",
      });
    sheets.push({
      page: spread.right,
      isLeft: false,
      role: spread.right === current ? "shown" : "beside",
    });
  }

  // The fullest page on a phone, so the others are as tall and turning never
  // changes the notebook's height.
  if (!sheets.some(({ page }) => isContents(page)))
    sheets.push({ page: pages[1], isLeft: true, role: "sizer" });

  const isClosed = current.isCover && !turn;
  const hasLeftBoard = !(turn ? turn.lower.isCover : current.isCover);

  const paper = ({ page, isLeft }: NotebookSheet): ReactNode => {
    if (page?.isCover)
      return <Cover year={year} message={coverMessage} formPlace={formPlace} />;
    // On one page the spine is always on the left.
    const corners = cn(
      "min-h-0 min-w-0 rounded-l-none",
      isLeft && "@4xl:rounded-l-sm @4xl:rounded-r-none",
    );
    const pageNumber = page && continuedNumber(page);
    return (
      <div className='relative grid min-w-0'>
        {page ? (
          <Paper
            title={
              pageNumber ? (page.section?.title ?? page.title) : page.title
            }
            pageNumber={pageNumber}
            heading={page.path === current.path ? "h1" : "h2"}
            className={corners}
            year={year}
            isLeft={isLeft}
            isHighlighted={page.section?.isHighlighted}
          >
            {contents[page.path]}
          </Paper>
        ) : (
          <div
            className={cn(
              "relative notebook paper rounded-sm shadow-md",
              corners,
            )}
          >
            <PageYear year={year} isLeft={isLeft} />
          </div>
        )}
        {/* The shade by the spine is the page's own, so it turns and bends with it. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-merino-900/30 to-transparent",
            isLeft && "@4xl:right-0 @4xl:left-auto @4xl:bg-linear-to-l",
          )}
        />
      </div>
    );
  };

  const cell = (sheet: NotebookSheet) => {
    const { page, isLeft, role } = sheet;
    const isUnseen = role === "front" || role === "back" || role === "sizer";
    return (
      <div
        key={page?.path ?? `blank ${role}`}
        data-side={role === "front" || role === "back" ? role : undefined}
        inert={isUnseen}
        aria-hidden={isUnseen || !page || undefined}
        className={cn(
          "col-start-1 row-start-1 grid min-w-0",
          !isLeft && "@4xl:col-start-2",
          // The cover is a little bigger than the pages.
          page?.isCover && "-m-2 @4xl:ml-0",
          isUnseen && "invisible",
          role === "beside" && "hidden @4xl:grid",
        )}
      >
        <PageStateProvider state={turn ? "turning" : role}>
          {paper(sheet)}
        </PageStateProvider>
      </div>
    );
  };

  const open = (event: MouseEvent, path: string) => {
    // Those open a new tab or window.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    follow(path);
  };

  return (
    <div className='@container'>
      {/* As wide as lets all of it be seen at once, but not tiny on a short screen. */}
      <div className='mx-auto flex w-full max-w-[min(36rem,max(24rem,(100svh-10rem)*0.75))] flex-col gap-2 @4xl:max-w-[min(72rem,max(56rem,(100svh-10rem)*1.5))]'>
        <div
          ref={frame}
          className={cn(
            "overflow-x-clip p-2 @4xl:overflow-x-visible",
            turn && "select-none",
          )}
        >
          <div
            ref={stage}
            {...swipe}
            className={cn(
              // On a phone, at least as tall as a page with a line for each month.
              "relative isolate grid min-h-132 touch-pan-y touch-pinch-zoom @4xl:min-h-0 @4xl:grid-cols-2",
              isClosed && "@4xl:-translate-x-1/4",
            )}
          >
            {/* The shape of a notebook, for pages with little on them. */}
            <div
              aria-hidden
              className='invisible col-start-1 row-start-1 aspect-3/4 self-start'
            />
            {/* The cover under the pages. On one page it's bound on the left, where
                the page before peeks out. */}
            {hasLeftBoard && (
              <div
                aria-hidden
                className='absolute -inset-y-2 right-1/2 -left-2 -z-10 hidden rounded-l-xl bg-big-stone-800 @4xl:block'
              />
            )}
            {!isClosed && (
              <>
                <div
                  aria-hidden
                  className='absolute -inset-2 -z-10 rounded-r-xl bg-big-stone-800 @4xl:left-1/2'
                />
                <div
                  aria-hidden
                  className='notebook paper absolute inset-y-0 -left-2 -z-10 w-2 @4xl:hidden'
                >
                  <div className='absolute inset-0 bg-linear-to-l from-merino-900/30 to-merino-900/10' />
                </div>
              </>
            )}
            {sheets.map(cell)}
            {turn && <Leaf key={turn.id} handle={leaf} turn={turn} />}
            {/* The same elements during a turn, or the finger pulling one would lose it. */}
            <Corner
              side='previous'
              // The inside of the cover doesn't fold either.
              hasFold={!turn && !!spread.left}
              className={cn(!turn && !previous && "hidden")}
              {...corner("previous")}
            />
            <Corner
              side='next'
              hasFold={!turn && !current.isCover}
              className={cn(
                !turn && !next && "hidden",
                !turn && !besideSpread.next && "@4xl:hidden",
              )}
              {...corner("next")}
            />
          </div>
        </div>
        <div ref={setFormPlace} className='empty:hidden' />
        <div className='@4xl:hidden'>
          <PageLinks current={current} previous={previous} next={next} onOpen={open} />
        </div>
        <div className='hidden @4xl:block'>
          <PageLinks
            current={current}
            previous={besideSpread.previous}
            next={besideSpread.next}
            onOpen={open}
          />
        </div>
      </div>
    </div>
  );
};
