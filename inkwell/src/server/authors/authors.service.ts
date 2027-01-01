import "server-only";
import { goalYear } from "@/server/goals/goal.rules";
import type { DrawerRow } from "@/types/drawers.type";
import { listAuthoredReads, listAuthoredTbr } from "./authors.model";
import { groupByAuthor } from "./authors.rules";

// The authors of the books finished in a year (F33), a reread counted again as for the
// publishers, with their books on the TBR as it is now.
export async function getAuthors(userId: string, year: number): Promise<DrawerRow[]> {
  const { startDate, endDate } = goalYear(year);
  const [reads, waiting] = await Promise.all([listAuthoredReads(userId, startDate, endDate), listAuthoredTbr(userId)]);
  return groupByAuthor(reads, waiting);
}
