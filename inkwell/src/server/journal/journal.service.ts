import "server-only";
import { ReadingStatus } from "@/generated/prisma/enums";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { goalYear } from "@/server/goals/goal.rules";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import { updateTracking } from "@/server/library/library.model";
import { getReaderDay } from "@/server/auth/reader-day.service";
import { updateStatus } from "@/server/library/library.service";
import { createReads, findNewestRead, updateReadDates } from "@/server/library/read-through.model";
import { getFirstLogYear } from "@/server/stats/stats.service";
import type { LogBook, LogDayChanges, ProgressEntry, ProgressMeasure, TrackerDay } from "@/types/journal.type";
import type { Tx } from "@/types/server.type";
import { finishedReadOn } from "./finished-read.rules";
import { readCovers, readToLog } from "./log-books.rules";
import { isTime, measuresFor, percentAt, totalFor } from "./progress.rules";
import * as sessionModel from "./reading-session.model";
import { trackerDays } from "./tracker.rules";

const inTransaction = <T>(outerTx: Tx | undefined, fn: (tx: Tx) => Promise<T>) =>
  outerTx ? fn(outerTx) : transaction(fn);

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
    return { percent, readId: readThroughId };
  });
}

// The read a day of this book belongs to: the current one, or the finished one
// it falls in.
async function readOn(
  userId: string,
  userBookId: string,
  book: NonNullable<Awaited<ReturnType<typeof sessionModel.findTrackedBook>>>,
  date: Date,
  tx: Tx,
) {
  if (book.status !== ReadingStatus.FINISHED) return book.readThroughs.at(0);
  return finishedReadOn(await sessionModel.findFinishedReads(userId, userBookId, tx), date);
}

// Records that a book was read on a day, today or a past one, with the reader
// where they were by then. Once per book and day; tracking progress records the
// day too. A book from the TBR moves to Reading, started that day, and a read
// can't have started after a day it was read, so an earlier day moves its start.
// A finished book stays on Finished, with its end date: only days up to it count.
export function markRead(userId: string, userBookId: string, date: Date, outerTx?: Tx) {
  return inTransaction(outerTx, async (tx) => {
    const book = await sessionModel.findTrackedBook(userId, userBookId, tx);
    if (!book) throw new NotFoundError("Book not found in your library");
    const moved = book.status === ReadingStatus.TO_READ;
    if (moved) await updateStatus(userId, userBookId, ReadingStatus.READING, date, undefined, tx);
    else if (book.status !== ReadingStatus.READING && book.status !== ReadingStatus.FINISHED) {
      throw new ValidationError("Only books on Reading, Finished or your TBR can be logged.");
    }

    const read = moved
      ? await findNewestRead(userId, userBookId, tx)
      : await readOn(userId, userBookId, book, date, tx);
    if (!read && book.status === ReadingStatus.FINISHED) {
      throw new ValidationError("A book can't be logged on a day after you finished it.");
    }
    const readThroughId = read?.id ?? (await openRead(userId, userBookId, tx));
    const before = await sessionModel.findSessionBy(userId, readThroughId, date, tx);
    if (before?.date.getTime() !== date.getTime()) {
      await sessionModel.createSession({ userBookId, readThroughId, date, percent: before?.percent ?? 0 }, tx);
    }
    // An unknown start stays unknown here; only "I read today" fills it in.
    if (read?.startedAt && read.startedAt > date) {
      await updateReadDates(userId, readThroughId, { startedAt: date, startedAtPrecision: "DAY" }, tx);
    }
    return { moved };
  });
}

// The "I read today" button. It also starts a current read with no start date,
// on the first day logged for it: today, unless the streak log has an earlier one.
export function markReadToday(userId: string, userBookId: string, today: Date) {
  return transaction(async (tx) => {
    await markRead(userId, userBookId, today, tx);
    const read = (await sessionModel.findTrackedBook(userId, userBookId, tx))?.readThroughs.at(0);
    if (!read || read.startedAt) return;
    const first = await sessionModel.findFirstSession(userId, read.id, tx);
    await updateReadDates(userId, read.id, { startedAt: first?.date ?? today, startedAtPrecision: "DAY" }, tx);
  });
}

// Takes a day off a book, with any progress tracked on it. If its read
// started that day, it starts on the next day it was read instead; with none
// left, its start is kept.
async function unmarkRead(userId: string, userBookId: string, date: Date, tx: Tx) {
  const book = await sessionModel.findTrackedBook(userId, userBookId, tx);
  if (!book) throw new NotFoundError("Book not found in your library");
  await sessionModel.deleteDaySessions(userId, userBookId, date, tx);
  const read = await readOn(userId, userBookId, book, date, tx);
  if (read?.startedAt?.getTime() !== date.getTime() || read.startedAtPrecision !== "DAY") return;
  const first = await sessionModel.findFirstSession(userId, read.id, tx);
  if (first && first.date > date) {
    await updateReadDates(userId, read.id, { startedAt: first.date, startedAtPrecision: "DAY" }, tx);
  }
}

// The streak log's calendar doesn't show earlier years, so they're refused too.
async function checkLogYear(userId: string, date: Date) {
  const first = await getFirstLogYear(userId, await getReaderDay(userId));
  if (date.getUTCFullYear() < first) throw new ValidationError(`Pick a day from ${first} on.`);
}

// Saves a day of the streak log: all of its changes or none.
export async function saveLogDay(userId: string, date: Date, { added, removed }: LogDayChanges) {
  await checkLogYear(userId, date);
  return transaction(async (tx) => {
    let moved = false;
    for (const id of removed) await unmarkRead(userId, id, date, tx);
    for (const id of added) moved = (await markRead(userId, id, date, tx)).moved || moved;
    return { moved };
  });
}

// The books for a day of the streak log, with the reader's own details over the
// catalog's: those read that day first, then those being read by then, then
// Reading, then those finished on that day or later, then the TBR.
export async function listLogBooks(userId: string, date: Date): Promise<LogBook[]> {
  await checkLogYear(userId, date);
  const rows = await sessionModel.listLogBooks(userId, date);
  const offered = rows.flatMap(({ id, status, authors, coverUrl, book, sessions, readThroughs }) => {
    const read = readToLog(status, readThroughs, date);
    const logged = sessions.length > 0;
    if (status === ReadingStatus.FINISHED && !logged && !read) return [];
    const details = {
      id,
      title: book.title,
      authors: authors.length ? authors : book.authors,
      coverUrl: coverUrl ?? book.coverUrl,
      status,
      logged,
    };
    return [{ details, covered: read !== undefined && readCovers(read, date) }];
  });
  const rest = offered.filter(({ details, covered }) => !details.logged && !covered);
  return [
    ...offered.filter(({ details }) => details.logged),
    ...offered.filter(({ details, covered }) => !details.logged && covered),
    ...rest.filter(({ details }) => details.status === ReadingStatus.READING),
    ...rest.filter(({ details }) => details.status === ReadingStatus.FINISHED),
    ...rest.filter(({ details }) => details.status === ReadingStatus.TO_READ),
  ].map(({ details }) => details);
}

// How much was read on each day of a year, for the notebook's reading tracker.
export async function getTrackerDays(userId: string, year: number): Promise<TrackerDay[]> {
  const { startDate, endDate } = goalYear(year);
  const books = await sessionModel.listYearBooks(userId, startDate, endDate);
  return trackerDays(books.map(({ id, book, sessions }) => ({ id, title: book.title, sessions })), year);
}
