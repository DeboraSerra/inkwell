import "server-only";
import { findPublisherByIsbn, findPublisherByTitle } from "@/server/metadata/metadata.service";
import type { UnpublishedBook } from "@/types/books.type";
import * as bookModel from "./book.model";

// Finds the publishers of books read (F27), since an Amazon import has none.

// Each can take a few requests to the providers, one after another.
const BOOKS_AT_ONCE = 40;
const TIME_LIMIT_MS = 120_000;
// Providers get new records, and one that was down looks the same as a miss.
const RETRY_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

// By ISBN it's this edition's. By title and authors it can be another's, so it's kept
// apart as a guess (asked by the user).
async function findPublisher(book: UnpublishedBook) {
  const publisher = book.isbn13 ? await findPublisherByIsbn(book.isbn13, book.authors) : undefined;
  if (publisher) return { publisher };
  return { guessedPublisher: await findPublisherByTitle(book) };
}

// The shared books finished by anyone that have no publisher, a few at a time. Never a
// reader's own documents. A book that fails is left for another day.
export async function fillMissingPublishers(now = Date.now()) {
  const books = await bookModel.listBooksWithoutPublisher(new Date(now - RETRY_AFTER_MS), BOOKS_AT_ONCE);
  const deadline = Date.now() + TIME_LIMIT_MS;
  let checked = 0;
  let found = 0;
  for (const book of books) {
    if (Date.now() > deadline) break;
    checked++;
    try {
      const result = await findPublisher(book);
      await bookModel.savePublisherCheck(book.id, result, new Date(now));
      if (result.publisher || result.guessedPublisher) found++;
    } catch (error) {
      console.warn("Finding a book's publisher failed", error);
    }
  }
  return { checked, found };
}
