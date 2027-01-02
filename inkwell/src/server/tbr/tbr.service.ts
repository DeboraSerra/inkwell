import "server-only";
import type { DatePrecision } from "@/generated/prisma/enums";
import { daysIn, readerDay } from "@/server/auth/reader-day.rules";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { findUserById } from "@/server/auth/user.model";
import { listReadBooks } from "@/server/library/library.model";
import type { Tx } from "@/types/server.type";
import type { BookChange, TbrYears } from "@/types/tbr.type";
import * as tbrEventModel from "./tbr-event.model";
import { hasTbr, tbrChange, tbrHistory, tbrYear } from "./tbr.rules";

// Records what changes to the reader's books did to their TBR, on the reader's
// day. In the same transaction as the changes, so there's never one without the
// other. Changes that don't touch the TBR are left out, and cost no query.
export async function recordTbrChanges(userId: string, changes: BookChange[], tx: Tx) {
  const rows = changes.flatMap(({ userBookId, before, after }) => {
    const change = tbrChange(before, after);
    // A removed book has no row left to point at.
    return change ? [{ ...change, userBookId: after ? userBookId : null }] : [];
  });
  if (rows.length === 0) return;
  const date = await getReaderDay(userId, tx);
  await tbrEventModel.createTbrEvents(userId, rows.map((row) => ({ ...row, date })), tx);
}

// When the reader got a book, and the day it was added, by their timezone.
const arrival = (book: { acquiredAt: Date | null; acquiredAtPrecision: DatePrecision; addedAt: Date } | null, toDay: (moment: Date) => Date) => ({
  acquired: partialDate(book?.acquiredAt, book?.acquiredAtPrecision) ?? null,
  addedAt: book ? toDay(book.addedAt) : null,
});

const partialDate = (date?: Date | null, precision?: DatePrecision) => (date && precision ? { date, precision } : undefined);

async function readHistory(userId: string) {
  const [user, events, readBooks] = await Promise.all([
    findUserById(userId),
    tbrEventModel.listTbrEvents(userId),
    listReadBooks(userId),
  ]);
  const toDay = daysIn(user?.timeZone);
  return tbrHistory(
    events.map(({ userBook, ...event }) => ({ ...event, ...arrival(userBook, toDay) })),
    readBooks.map(({ id, formats, readThroughs, ...book }) => ({
      userBookId: id,
      formats,
      ...arrival(book, toDay),
      reads: readThroughs.map((read) => ({
        started: partialDate(read.startedAt, read.startedAtPrecision),
        ended: partialDate(read.endedAt, read.endedAtPrecision),
      })),
    })),
    readerDay(user),
  );
}

// A year of the TBR tracker, up to the reader's month: of all books, and of each
// format. Months before the recording are worked out from the books' dates.
export async function getTbrYears(userId: string, year: number): Promise<TbrYears> {
  const history = await readHistory(userId);
  return {
    ALL: tbrYear(history, year),
    EBOOK: tbrYear(history, year, "EBOOK"),
    PHYSICAL: tbrYear(history, year, "PHYSICAL"),
    AUDIO: tbrYear(history, year, "AUDIO"),
  };
}

// Those of these years with a book on the TBR at some time.
export async function listTbrYears(userId: string, years: readonly number[]): Promise<number[]> {
  const history = await readHistory(userId);
  return years.filter((year) => hasTbr(tbrYear(history, year)));
}
