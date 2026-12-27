import "./load-env";
import { prisma } from "@/server/db";
import { planDocClaims } from "@/server/imports/shared-docs.rules";
import type { DocClaim } from "@/types/imports.type";

// Makes the documents saved as shared books private, so a published book can
// replace them (only a reader's own documents are matched, Phase 8.3b). The
// library entry isn't touched, so its status, reads, dates and lists stay.
// Changes nothing without --apply, and is safe to run again.
// Preview: npx tsx prisma/claim-shared-docs.ts
// Repair:  npx tsx prisma/claim-shared-docs.ts --apply
// Add --all to include those with no private copy: check that list first.
const apply = process.argv.includes("--apply");
const all = process.argv.includes("--all");

// Nothing here identifies a published book, as an ASIN, ISBN or provider id would.
const LOOKS_LIKE_A_DOC = {
  ownerId: null,
  metadataSource: "AMAZON",
  asin: null,
  isbn13: null,
  isbn10: null,
  openLibraryId: null,
  googleBooksId: null,
} as const;

async function loadDocs() {
  const books = await prisma.book.findMany({
    where: { ...LOOKS_LIKE_A_DOC, userBooks: { some: {} } },
    select: { id: true, title: true, dedupeKey: true, userBooks: { select: { userId: true } } },
    orderBy: { title: "asc" },
  });
  const copies = await prisma.book.findMany({
    where: { ownerId: { not: null } },
    select: { id: true, ownerId: true, dedupeKey: true, _count: { select: { userBooks: true } } },
  });
  return {
    shared: books.map(({ userBooks, ...book }) => ({ ...book, readerIds: userBooks.map(({ userId }) => userId) })),
    copies: copies.flatMap(({ ownerId, _count, ...copy }) =>
      ownerId ? [{ ...copy, ownerId, inLibrary: _count.userBooks > 0 }] : [],
    ),
  };
}

// Both are checked again as they're written, in case the library changed since it was read.
async function applyClaim({ title, bookId, ownerId, copyIds }: DocClaim) {
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.book.updateMany({
      where: { ...LOOKS_LIKE_A_DOC, id: bookId, userBooks: { some: { userId: ownerId }, none: { userId: { not: ownerId } } } },
      data: { ownerId },
    });
    if (claimed.count !== 1) throw new Error(`"${title}" changed since it was read; run this again`);
    await tx.book.deleteMany({ where: { id: { in: copyIds }, ownerId, userBooks: { none: {} } } });
  });
}

async function main() {
  console.log(`Database: ${new URL(process.env.DATABASE_URL ?? "").hostname}\n`);
  const { shared, copies } = await loadDocs();
  const { claims, skips, noCopy } = planDocClaims(shared, copies, all);

  for (const claim of claims) {
    if (apply) await applyClaim(claim);
    console.log(`${apply ? "Repaired" : "Would repair"}: ${claim.title}`);
  }
  for (const { title, reason } of skips) console.log(`Skipped, ${reason}: ${title}`);
  for (const { title } of noCopy) console.log(`Left alone, no private copy: ${title}`);

  console.log(`\n${apply ? "Repaired" : "Would repair"} ${claims.length}, skipped ${skips.length}, left alone ${noCopy.length}.`);
  if (!apply) console.log("Nothing was changed. Run it again with --apply to repair them.");
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
