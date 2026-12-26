import { randomInt } from "node:crypto";
import { getBookDetails } from "@/server/library/library.service";
import type { LibrarianPick } from "@/types/librarian.type";
import * as librarianModel from "./librarian.model";
import { pickAny } from "./librarian.rules";

export const countTbr = (userId: string) => librarianModel.countTbr(userId);

// Any book of the reader's TBR. `picked` are the ones this visit already had.
export async function pickAnyBook(userId: string, picked: string[]): Promise<LibrarianPick> {
  const rows = await librarianModel.listTbrIds(userId);
  const pick = pickAny(rows.map(({ id }) => id), picked, randomInt);
  if (!pick) return {};
  const { id, title, authors, coverUrl, formats, genre, trope, pageCount, audioMinutes, lengthCategory } =
    await getBookDetails(userId, pick.id);
  return {
    book: { id, title, authors, coverUrl, formats, genre, trope, pageCount, audioMinutes, lengthCategory },
    startedOver: pick.startedOver,
  };
}
