import "server-only";
import { BookFormat, UserBookSource } from "@/generated/prisma/enums";
import { findOrCreateAmazonBook, findOrCreateAmazonDoc } from "@/server/books/book.service";
import { dedupeKey } from "@/server/books/dedupe";
import { transaction } from "@/server/db";
import { findReplacement } from "@/server/library/editions.service";
import { addBookToLibrary } from "@/server/library/library.service";
import type { AmazonBookDetails, AmazonDocDetails } from "@/types/books.type";
import type { Acquired } from "@/types/imports.type";
import type { Tx } from "@/types/server.type";

// One transaction per book, so a long import doesn't hold one open, and running
// it again after a failure just finds the books already added.
// The purchase date goes to the reader's own copy, never into the catalog.
async function importEach<T>(
  userId: string,
  rows: (T & Acquired)[],
  findOrCreate: (row: T, tx: Tx) => Promise<{ id: string; ownerId: string | null }>,
) {
  let created = 0;
  // Shared books new to this library, for enrichment after the response.
  const sharedBookIds: string[] = [];
  for (const { acquired, ...details } of rows) {
    const added = await transaction(async (tx) => {
      const found = await findOrCreate(details as T, tx);
      // One the reader replaced with another edition (F8) goes to that edition.
      const replacementId = await findReplacement(userId, { bookId: found.id }, tx);
      const book = replacementId ? { id: replacementId, ownerId: null } : found;
      const result = await addBookToLibrary(
        userId,
        { bookId: book.id, formats: [BookFormat.EBOOK], source: UserBookSource.AMAZON_IMPORT, acquired },
        tx,
      );
      return { ...result, book };
    });
    if (!added.created) continue;
    created++;
    if (!added.book.ownerId) sharedBookIds.push(added.book.id);
  }
  return { created, existing: rows.length - created, sharedBookIds };
}

export function importAmazonBooks(userId: string, books: (AmazonBookDetails & Acquired)[]) {
  return importEach(userId, books, findOrCreateAmazonBook);
}

// Personal documents stay private to the user who imports them.
export function importAmazonDocs(userId: string, docs: (AmazonDocDetails & Acquired)[]) {
  return importEach(userId, docs, async (doc, tx) => {
    // A replaced document was deleted, so it's found by its key, before it's made again.
    const key = dedupeKey(doc.title, doc.authors);
    const replacementId = await findReplacement(userId, { bookId: null, dedupeKey: key }, tx);
    return replacementId ? { id: replacementId, ownerId: null } : findOrCreateAmazonDoc(userId, doc, tx);
  });
}
