import { DRAWERS, fillDrawers } from "@/lib/drawers";
import type { DrawerRow } from "@/types/drawers.type";
import { cn } from "cn";
import type { ReactNode } from "react";
import { Drawer, DRAWER } from "./Drawer";
import { DrawerBooks } from "./DrawerBooks";

export const booksLabel = (count: number) =>
  `${count} ${count === 1 ? "book" : "books"}`;

// A card catalogue, chosen by the user for the publishers (F27) and the authors (F33): a
// drawer for each, in their order, and the last for all the others, so it's a single page.
// It always has all its drawers, some of them with no label. `about` is what a drawer says
// over its books, and `others` what those in the last one are, such as "authors".
// `other` is a line of the last drawer, in place of the name with its books.
export const Cabinet = ({
  label,
  rows,
  nameless = "",
  others: kind,
  about,
  other,
}: Readonly<{
  label: string;
  rows: DrawerRow[];
  nameless?: string;
  others: { one: string; many: string };
  about: (row: DrawerRow) => ReactNode;
  other?: (row: DrawerRow) => ReactNode;
}>) => {
  const { shown, others } = fillDrawers(rows);
  const used = shown.length + (others.length > 0 ? 1 : 0);
  const empty = Array.from(
    { length: DRAWERS - used },
    (_, index) => `empty ${index}`,
  );
  return (
    <ul
      aria-label={label}
      className='mx-auto grid h-[calc(28rem+var(--page-extra))] max-w-lg grid-cols-2 grid-rows-9 gap-1 rounded-md bg-(--cabinet) p-1.5 shadow-md @4xl:h-[calc(30rem+var(--page-extra))] @4xl:gap-1.5 @4xl:p-2'
    >
      {shown.map((row) => (
        <li key={row.name ?? ""} className='min-h-0 min-w-0'>
          <Drawer
            label={row.name ?? nameless}
            isMuted={!row.name}
            count={row.count}
            title={row.name ?? nameless}
          >
            <p className='text-muted-foreground'>{about(row)}</p>
            <DrawerBooks of={row.name ?? nameless} row={row} />
          </Drawer>
        </li>
      ))}
      {others.length > 0 && (
        <li className='min-h-0 min-w-0'>
          <Drawer
            label={`Other ${others.length}`}
            title={`${others.length} other ${others.length === 1 ? kind.one : kind.many}`}
          >
            <ul className={cn("flex flex-col", other ? "gap-1" : "gap-3")}>
              {others.map((row) => (
                <li key={row.name} className='flex flex-col gap-1'>
                  {other?.(row) ?? (
                    <>
                      <p className='flex justify-between gap-3'>
                        <span className='min-w-0 font-medium wrap-anywhere'>
                          {row.name}
                        </span>{" "}
                        <span className='shrink-0 text-muted-foreground'>
                          {booksLabel(row.count)}
                        </span>
                      </p>
                      <DrawerBooks of={row.name ?? nameless} row={row} />
                    </>
                  )}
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
