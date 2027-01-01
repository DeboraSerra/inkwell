import type { DrawerRow } from "@/types/drawers.type";

// The cabinet's drawers, as many as fit on the smallest notebook (Cabinet.tsx).
export const DRAWERS = 18;

// Those with a drawer of their own, and those that share the last one when there are more
// (asked by the user). The books with no name always have theirs.
export function fillDrawers(rows: readonly DrawerRow[]) {
  if (rows.length <= DRAWERS) return { shown: [...rows], others: [] };
  const known = rows.filter(({ name }) => name);
  const unknown = rows.filter(({ name }) => !name);
  const room = DRAWERS - 1 - unknown.length;
  return { shown: [...known.slice(0, room), ...unknown], others: known.slice(room) };
}
