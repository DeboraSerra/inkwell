import { describe, expect, it } from "vitest";
import { planDocClaims } from "@/server/imports/shared-docs.rules";
import type { DocCopy, SharedDoc } from "@/types/imports.type";

const shared = (overrides: Partial<SharedDoc> = {}): SharedDoc => ({
  id: "shared",
  title: "My_Notes",
  dedupeKey: "my notes|",
  readerIds: ["user-1"],
  ...overrides,
});
const copy = (overrides: Partial<DocCopy> = {}): DocCopy => ({
  id: "copy",
  ownerId: "user-1",
  dedupeKey: "my notes|",
  inLibrary: false,
  ...overrides,
});

describe("planDocClaims", () => {
  it("gives the shared book to its only reader, and drops every unused copy of theirs", () => {
    expect(planDocClaims([shared()], [copy(), copy({ id: "copy-2" })])).toEqual({
      claims: [{ title: "My_Notes", bookId: "shared", ownerId: "user-1", copyIds: ["copy", "copy-2"] }],
      skips: [],
      noCopy: [],
    });
  });

  it("leaves a book alone without a private copy of the same reader's", () => {
    const doc = shared();
    for (const copies of [[], [copy({ dedupeKey: "other|" })], [copy({ ownerId: "user-2" })]]) {
      expect(planDocClaims([doc], copies)).toEqual({ claims: [], skips: [], noCopy: [doc] });
    }
  });

  it("claims a book without a private copy only when asked", () => {
    const { claims, noCopy } = planDocClaims([shared()], [], true);
    expect(claims).toEqual([{ title: "My_Notes", bookId: "shared", ownerId: "user-1", copyIds: [] }]);
    expect(noCopy).toEqual([]);
    expect(planDocClaims([shared({ readerIds: ["user-1", "user-2"] })], [], true).claims).toEqual([]);
  });

  it.each([false, true])("leaves a reader's two library entries to the merge script (all: %s)", (all) => {
    const { claims, skips } = planDocClaims([shared()], [copy({ inLibrary: true })], all);
    expect(claims).toEqual([]);
    expect(skips[0].reason).toContain("merge-duplicate-docs.ts");
  });

  it("never takes a book another reader has too", () => {
    const { claims, skips } = planDocClaims([shared({ readerIds: ["user-1", "user-2"] })], [copy()]);
    expect(claims).toEqual([]);
    expect(skips).toEqual([{ title: "My_Notes", reason: "another reader has it too" }]);
  });

  it("skips a title several shared books have", () => {
    const { claims, skips } = planDocClaims([shared(), shared({ id: "shared-2" })], [copy()]);
    expect(claims).toEqual([]);
    expect(skips).toHaveLength(2);
  });
});
