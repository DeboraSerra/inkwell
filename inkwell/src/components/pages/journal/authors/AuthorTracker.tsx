import { notYet } from "@/lib/year-text";
import type { DrawerRow } from "@/types/drawers.type";
import { booksLabel, Cabinet } from "../cabinet/Cabinet";
import { AuthorLink } from "./AuthorLink";

// The authors of the year's finished books (F33), most read first, then best rated.
export const AuthorTracker = ({
  year,
  current,
  rows,
}: Readonly<{ year: number; current: number; rows: DrawerRow[] }>) =>
  rows.length === 0 ? (
    <p className='text-center'>No books finished {notYet(year, current)}.</p>
  ) : (
    <Cabinet
      label={`Authors in ${year}`}
      rows={rows}
      others={{ one: "author", many: "authors" }}
      about={({ count }) => `${booksLabel(count)} finished in ${year}`}
      other={({ name, count }) => (
        <AuthorLink name={name ?? ""} books={booksLabel(count)} />
      )}
    />
  );
