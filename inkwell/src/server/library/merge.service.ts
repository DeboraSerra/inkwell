import "server-only";
import { transaction } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import type { MergeChoices, MergePreview } from "@/types/library.type";
import type { Db } from "@/types/server.type";
import { findEditions } from "./book-edition.model";
import { editionsOf, joinEditions, mainFirst } from "./edition-list.rules";
import { mergeInto } from "./editions.service";
import * as libraryModel from "./library.model";
import { askedDetails, chosenDetails, mergeBook, ownDetailsFor } from "./merge-choice.rules";
import { mergedEntry, mergedState, repeatedReads } from "./merge.rules";
import { readerTopicFields } from "./reader-topics.service";

// Merging two books of the library by hand (F19), such as a translation no provider knows.
// Every function takes the signed-in user's id first.

async function findEntry(userId: string, userBookId: string, db?: Db) {
  const row = await libraryModel.findUserBookWithCatalog(userId, userBookId, db);
  if (!row) throw new NotFoundError("Book not found in your library");
  const editions = editionsOf(row, await findEditions(userId, userBookId, db));
  return { row, editions, book: mergeBook(row, editions) };
}

async function findBoth(userId: string, userBookId: string, otherId: string, db?: Db) {
  if (userBookId === otherId) throw new ValidationError("Choose a different book to merge with.");
  return { this: await findEntry(userId, userBookId, db), other: await findEntry(userId, otherId, db) };
}

const isGoing = ({ outcome }: { outcome: unknown }) => outcome === null;

// Both books and what they'd become, to show before anything is saved.
export async function previewMerge(userId: string, userBookId: string, otherId: string): Promise<MergePreview> {
  const both = await findBoth(userId, userBookId, otherId);
  const keep = both.this.row;
  const drop = both.other.row;
  const books = { this: both.this.book, other: both.other.book };
  const joinsReads = keep.readThroughs.some(isGoing) && drop.readThroughs.some(isGoing);
  return {
    books,
    asked: askedDetails(books),
    ...mergedState(keep, drop),
    reads: keep.readThroughs.length + drop.readThroughs.length - (joinsReads ? 1 : 0),
    joinsReads,
    repeated: repeatedReads(keep.readThroughs, drop.readThroughs),
  };
}

// The entry `userBookId` stays, whichever book is the main edition, with both as its editions.
export function mergeBooks(userId: string, userBookId: string, otherId: string, choices: MergeChoices) {
  return transaction(async (tx) => {
    await libraryModel.lockUserBooks(userId, [userBookId, otherId], tx);
    const both = await findBoth(userId, userBookId, otherId, tx);
    const keep = both.this.row;
    const drop = both.other.row;
    const main = both[choices.main].row;
    const chosen = chosenDetails({ this: both.this.book, other: both.other.book }, choices);
    const details = {
      ...mergedEntry(keep, drop, true),
      ...ownDetailsFor(chosen, main.book),
      // Not asked: it's of the edition shown.
      publisher: main.publisher,
      ...(await readerTopicFields(chosen, main.book, tx)),
      audioMinutes: chosen.audioMinutes,
    };
    const editions = mainFirst(joinEditions(both.this.editions, both.other.editions), main.bookId);
    await mergeInto(userId, keep, drop, editions, details, tx);
    // Once the other entry is gone: a book is the main one of a single entry.
    if (main.bookId !== keep.bookId) await libraryModel.changeUserBookBook(userId, keep.id, main.bookId, tx);
  });
}
