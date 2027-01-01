"use client";

import { exampleContext } from "@/components/contexts/ExampleContext";
import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { usePageTurn } from "@/hooks/use-page-turn";
import { openPage } from "@/lib/journal-pages";
import type {
  JournalPage,
  NotebookSheet,
  OpenNotebook,
} from "@/types/journal.type";
import { cn } from "cn";
import { type MouseEvent, type ReactNode, useState } from "react";
import { CloseNotebook } from "./CloseNotebook";
import { Corner } from "./Corner";
import { Cover } from "./Cover";
import { ImagesDialog } from "./images/ImagesDialog";
import { Leaf } from "./Leaf";
import { NotebookBoard } from "./NotebookBoard";
import { NotebookPage } from "./NotebookPage";
import { PageLinks } from "./PageLinks";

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
  const { year, pages, contents, coverMessage = null, isExample = false } = loaded;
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
    return (
      <NotebookPage
        year={year}
        page={page}
        isLeft={isLeft}
        heading={page?.path === current.path ? "h1" : "h2"}
      >
        {page && contents[page.path]}
      </NotebookPage>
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

  // An example's pages are only in this notebook, so its links don't leave it.
  const stayInside = (event: MouseEvent) => {
    const path = event.target instanceof Element && event.target.closest("a")?.getAttribute("href");
    if (!path || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // The link's own click would come after the turn began, when it already leads further.
    event.stopPropagation();
    follow(path);
  };

  return (
    <exampleContext.Provider value={isExample}>
    <div className='@container' onClickCapture={isExample ? stayInside : undefined}>
      {/* As wide as lets all of it be seen at once, but not tiny on a short screen. */}
      <div className='mx-auto flex w-full max-w-[min(36rem,max(24rem,(100svh-12rem)*0.75))] flex-col gap-2 @4xl:max-w-[min(72rem,max(56rem,(100svh-12rem)*1.5))]'>
        {!isExample && (
          <div className='-mb-2 flex justify-between'>
            <ImagesDialog year={year} path={current.path} />
            <CloseNotebook path={pages[0].path} isClosed={current.isCover} onOpen={open} />
          </div>
        )}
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
            {/* The cover under the pages. */}
            {hasLeftBoard && (
              <div
                aria-hidden
                className='absolute -inset-y-2 right-1/2 -left-2 -z-10 hidden rounded-l-xl bg-big-stone-800 @4xl:block'
              />
            )}
            {!isClosed && <NotebookBoard />}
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
        <div>
          <div className='@4xl:hidden'>
            <PageLinks
              current={current}
              previous={previous}
              next={next}
              onOpen={open}
            />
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
    </div>
    </exampleContext.Provider>
  );
};
