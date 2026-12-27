import type { DocClaim, DocClaimPlan, DocCopy, SharedDoc } from "@/types/imports.type";

// Documents saved as shared books, before private ones existed or because the
// Docs tab wasn't recognised. Each one whose only reader also has an unused
// private copy of it becomes that reader's document, and the copy goes. The
// shared book is the one kept, since it holds the genres and the synopsis.
// Those with no private copy are only claimed when asked, after a look at the
// list, since nothing else proves they're documents.
export function planDocClaims(shared: readonly SharedDoc[], copies: readonly DocCopy[], withoutCopy = false): DocClaimPlan {
  const claims: DocClaim[] = [];
  const skips: DocClaimPlan["skips"] = [];
  const noCopy: SharedDoc[] = [];

  for (const doc of shared) {
    const same = copies.filter((copy) => copy.dedupeKey === doc.dedupeKey && doc.readerIds.includes(copy.ownerId));
    if (same.some((copy) => copy.inLibrary)) {
      skips.push({ title: doc.title, reason: "both copies are in the library (use merge-duplicate-docs.ts)" });
      continue;
    }
    if (same.length === 0 && !withoutCopy) {
      noCopy.push(doc);
      continue;
    }
    const twins = shared.filter((other) => other.dedupeKey === doc.dedupeKey);
    if (doc.readerIds.length > 1) skips.push({ title: doc.title, reason: "another reader has it too" });
    else if (twins.length > 1) skips.push({ title: doc.title, reason: `${twins.length} shared books have this title` });
    else claims.push({ title: doc.title, bookId: doc.id, ownerId: doc.readerIds[0], copyIds: same.map((copy) => copy.id) });
  }
  return { claims, skips, noCopy };
}
