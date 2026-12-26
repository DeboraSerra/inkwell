import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import { updateTracking } from "@/server/library/library.model";
import { updateStatus } from "@/server/library/library.service";
import { createReads, findNewestRead } from "@/server/library/read-through.model";
import type { ProgressEntry, ProgressMeasure } from "@/types/journal.type";
import type { Tx } from "@/types/server.type";
import { isTime, measuresFor, percentAt, totalFor } from "./progress.rules";
import * as sessionModel from "./reading-session.model";

// A book on Reading normally has an open read; one that has none gets it
// here, with no dates, since when it started isn't known.
async function openRead(userId: string, userBookId: string, tx: Tx) {
  await createReads([{ userBookId }], tx);
  const read = await findNewestRead(userId, userBookId, tx);
  if (!read) throw new NotFoundError("Book not found in your library");
  return read.id;
}

// How far into the book the typed position is. Refuses one past its end.
function percentOf(measure: ProgressMeasure, value: number, total: number | null) {
  if (measure === "PERCENT") return value;
  if (total === null) {
    throw new ValidationError(isTime(measure) ? "Enter the audiobook's length." : "Enter how many pages the book has.");
  }
  if (value > total) {
    throw new ValidationError(
      isTime(measure) ? `This audiobook is ${formatAudioLength(total)} long.` : `This book has ${total} pages.`,
    );
  }
  return percentAt(measure, value, total);
}

// Records how far the reader is in a book they're reading, on a day, as a
// percentage whichever way they typed it. That way is remembered for the book,
// and a length they typed or corrected is saved on their copy. Finishing the book records it as all read, and moves it
// to Finished on that day.
export function trackProgress(
  userId: string,
  userBookId: string,
  { measure, value, total: typed, date, finished }: ProgressEntry,
) {
  return transaction(async (tx) => {
    const book = await sessionModel.findTrackedBook(userId, userBookId, tx);
    if (!book) throw new NotFoundError("Book not found in your library");
    if (book.status !== ReadingStatus.READING) {
      throw new ValidationError("Move this book to Reading to track your progress.");
    }
    if (!measuresFor(book.formats).includes(measure)) {
      throw new ValidationError("This book can't be tracked that way. Check its formats.");
    }

    const known = totalFor(measure, { pageCount: book.pageCount ?? book.book.pageCount, audioMinutes: book.audioMinutes });
    const percent = finished ? 100 : percentOf(measure, value ?? 0, typed ?? known);
    const corrected = measure !== "PERCENT" && typed !== undefined && typed !== known;
    const length = isTime(measure) ? { audioMinutes: typed } : { pageCount: typed };
    await updateTracking(userId, userBookId, { trackBy: measure, ...(corrected && length) }, tx);

    const readThroughId = book.readThroughs.at(0)?.id ?? (await openRead(userId, userBookId, tx));
    await sessionModel.createSession({ userBookId, readThroughId, date, percent }, tx);
    if (finished) await updateStatus(userId, userBookId, ReadingStatus.FINISHED, date, undefined, tx);
    return percent;
  });
}

// "I read today": records the day, with the reader where they already were.
// Once per book and day; tracking progress records the day too.
export function markRead(userId: string, userBookId: string, date: Date) {
  return transaction(async (tx) => {
    const book = await sessionModel.findTrackedBook(userId, userBookId, tx);
    if (!book) throw new NotFoundError("Book not found in your library");
    if (book.status !== ReadingStatus.READING) {
      throw new ValidationError("Move this book to Reading to mark it as read today.");
    }
    const read = book.readThroughs.at(0);
    const latest = read?.sessions.at(0);
    if (latest?.date.getTime() === date.getTime()) return;
    const readThroughId = read?.id ?? (await openRead(userId, userBookId, tx));
    await sessionModel.createSession({ userBookId, readThroughId, date, percent: latest?.percent ?? 0 }, tx);
  });
}
