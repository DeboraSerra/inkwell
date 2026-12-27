import { cn } from "cn";
import type { JournalPage, OpenedPage } from "@/types/journal.type";
import { Caveat } from "next/font/google";
import { Cover } from "./Cover";
import { Page } from "./Page";
import { PageLinks } from "./PageLinks";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

// A year's notebook: its cover, alone, or two pages side by side where the
// notebook itself is wide enough for them (56rem), and only the opened one
// where it isn't (11a3). CSS chooses, so nothing moves on loading, and the page
// stays the same when the window changes.
export const Journal = ({
  year,
  pages,
  opened,
  coverMessage,
}: Readonly<{
  year: number;
  pages: JournalPage[];
  opened: OpenedPage;
  coverMessage: string | null;
}>) => {
  const { page, previous, next, spread, besideSpread } = opened;
  if (page.isCover) {
    // As wide as lets all of it be seen at once, but not tiny on a short screen.
    return (
      <div className={cn(caveat.variable, "mx-auto flex min-h-full max-w-[min(32rem,max(20rem,(100svh-10rem)*0.75))] flex-col gap-2")}>
        <Cover year={year} message={coverMessage} />
        <PageLinks next={next} />
      </div>
    );
  }
  const sides = [
    { side: spread.left, corners: "@4xl:rounded-r-none" },
    { side: spread.right, corners: "@4xl:rounded-l-none" },
  ];
  return (
    <div className={cn(caveat.variable, "@container flex min-h-full flex-col")}>
      <div className='mx-auto flex w-full max-w-2xl grow flex-col gap-2 @4xl:max-w-6xl'>
        <div className='relative grid grow @4xl:grid-cols-2'>
          {sides.map(({ side, corners }) =>
            side ? (
              <Page
                key={side.path}
                pages={pages}
                page={side}
                isOpened={side === page}
                className={cn("min-h-0 min-w-0", corners, side !== page && "hidden @4xl:block")}
              />
            ) : (
              <div
                key='blank'
                aria-hidden
                className={cn("notebook paper hidden rounded-sm shadow-md @4xl:block", corners)}
              />
            ),
          )}
          {/* The fold between the two pages. */}
          <div
            aria-hidden
            className='pointer-events-none absolute inset-y-0 left-1/2 hidden w-16 -translate-x-1/2 bg-linear-to-r from-transparent via-merino-900/30 to-transparent @4xl:block'
          />
        </div>
        <div className='@4xl:hidden'>
          <PageLinks previous={previous} next={next} />
        </div>
        <div className='hidden @4xl:block'>
          <PageLinks previous={besideSpread.previous} next={besideSpread.next} />
        </div>
      </div>
    </div>
  );
};
