import { notYet } from "@/lib/year-text";
import { DRAWERS, fillDrawers } from "@/server/publishers/publishers.rules";
import type { PublisherRow } from "@/types/publishers.type";
import { Drawer, DRAWER } from "./Drawer";

const NO_PUBLISHER = "No publisher";
const booksLabel = (count: number) => `${count} ${count === 1 ? "book" : "books"}`;

// The publishers of the year's finished books (F27), on the drawers of a card catalogue, most
// read first (chosen by the user). It's a single page: the last drawer has those with no
// drawer of their own. The cabinet always has all its drawers, some of them with no label.
export const PublisherTracker = ({ year, rows }: Readonly<{ year: number; rows: PublisherRow[] }>) => {
  if (rows.length === 0) return <p className='text-center'>No books finished {notYet(year)}.</p>;
  const { shown, others } = fillDrawers(rows);
  const used = shown.length + (others.length > 0 ? 1 : 0);
  const empty = Array.from({ length: DRAWERS - used }, (_, index) => `empty ${index}`);
  return (
    <ul
      aria-label={`Publishers in ${year}`}
      className='mx-auto grid h-[calc(28rem+var(--page-extra))] max-w-lg grid-cols-2 grid-rows-9 gap-1 rounded-md bg-(--cabinet) p-1.5 shadow-md @4xl:h-[calc(30rem+var(--page-extra))] @4xl:gap-1.5 @4xl:p-2'
    >
      {shown.map(({ name, count }) => (
        <li key={name ?? ""} className='min-h-0 min-w-0'>
          <Drawer label={name ?? NO_PUBLISHER} isMuted={!name} count={count} title={name ?? NO_PUBLISHER}>
            <p>
              {booksLabel(count)} finished in {year}
              {!name && ". You can add a publisher by editing the book."}
            </p>
          </Drawer>
        </li>
      ))}
      {others.length > 0 && (
        <li className='min-h-0 min-w-0'>
          <Drawer label={`Other ${others.length}`} title={`${others.length} other publishers`}>
            <ul className='flex flex-col gap-1'>
              {others.map(({ name, count }) => (
                <li key={name} className='flex justify-between gap-3'>
                  <span className='min-w-0 wrap-anywhere'>{name}</span> <span className='shrink-0 text-muted-foreground'>{booksLabel(count)}</span>
                </li>
              ))}
            </ul>
          </Drawer>
        </li>
      )}
      {empty.map((key) => (
        <li key={key} aria-hidden className={DRAWER} />
      ))}
    </ul>
  );
};
