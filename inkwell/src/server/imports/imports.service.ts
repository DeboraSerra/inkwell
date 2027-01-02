import "server-only";
import { BookFormat, UserBookSource } from "@/generated/prisma/enums";
import { findExistingBook, findOrCreateAmazonBook, findOrCreateAmazonDoc } from "@/server/books/book.service";
import { dedupeKey } from "@/server/books/dedupe";
import { transaction } from "@/server/db";
import { findReplacement } from "@/server/library/editions.service";
import { findUserBookByBookId } from "@/server/library/library.model";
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

// The edition in place of a document the reader replaced. The document was deleted, so it's
// known by its key, and looked for before it's made again.
const findReplacedDoc = (userId: string, { title, authors }: AmazonDocDetails, tx: Tx) =>
  findReplacement(userId, { bookId: null, dedupeKey: dedupeKey(title, authors) }, tx);

// Documents can be imported as books, since the tab is the reader's choice. One the reader
// has as a book too is that book.
export function importAmazonBooks(userId: string, books: (AmazonBookDetails & Acquired)[]) {
  return importEach(userId, books, async (book, tx) => {
    const replacementId = await findReplacedDoc(userId, book, tx);
    if (!replacementId) return findOrCreateAmazonBook(book, tx);
    const existing = await findExistingBook(book, tx);
    const isThere = existing && (await findUserBookByBookId(userId, existing.id, tx));
    return isThere ? existing : { id: replacementId, ownerId: null };
  });
}

// Personal documents stay private to the user who imports them.
export function importAmazonDocs(userId: string, docs: (AmazonDocDetails & Acquired)[]) {
  return importEach(userId, docs, async (doc, tx) => {
    const replacementId = await findReplacedDoc(userId, doc, tx);
    return replacementId ? { id: replacementId, ownerId: null } : findOrCreateAmazonDoc(userId, doc, tx);
  });
}
