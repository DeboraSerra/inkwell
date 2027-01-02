import { notYet } from "@/lib/year-text";
import type { DrawerRow } from "@/types/drawers.type";
import { booksLabel, Cabinet } from "../cabinet/Cabinet";

// The publishers of the year's finished books (F27), most read first, then best rated.
export const PublisherTracker = ({ year, current, rows }: Readonly<{ year: number; current: number; rows: DrawerRow[] }>) =>
  rows.length === 0 ? (
    <p className='text-center'>No books finished {notYet(year, current)}.</p>
  ) : (
    <Cabinet
      label={`Publishers in ${year}`}
      rows={rows}
      nameless='No publisher'
      others={{ one: "publisher", many: "publishers" }}
      about={({ name, count }) => (
        <>
          {booksLabel(count)} finished in {year}
          {!name && ". You can add a publisher by editing the book."}
        </>
      )}
    />
  );
