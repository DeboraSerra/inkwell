# Phase 8.3 — Add-book fixes and wishlist hearts

[← Plan overview](README.md)

✅ Built (2026-12-26): 8.3a–8.3c. Closed by the user on 2026-12-26. Asked by the user on 2026-12-26. Fixes first (8.3a, 8.3b), then the feature (8.3c). One step at a time; questions answered on 2026-12-26 (at the end).

**Applies to every step**

- **Build on what's there;** pure logic in a `*.rules.ts`, tested directly. Tests follow the "Directory layout" rule in `AGENTS.md`, coverage stays at 95%.
- Each step ends with `npx tsc --noEmit`, `npm run lint` and `npm test` passing; the user runs `npm run build` at the end.

## 8.3a — The typed title is lost on leaving the field (fix)

On `/books/new`, typing a title that isn't in the results and clicking outside empties the title, so the book can't be added by hand.

**Cause** (reproduced in a component test): the page doesn't reload and the other fields keep their values. When the results list closes without a pick, Base UI's combobox clears its text with the reason `input-clear`, and `TitleSearchField`'s `onInputValueChange` accepts that reason. Clicking outside, Tab and Escape all do it, with or without results.

1. `TitleSearchField`: ignore the clear that comes from the list closing, and keep the reader's own edits, including deleting the whole title.
2. Tests: the title stays after a click outside, Tab and Escape, with results and with none; deleting all the text still empties it; the form then submits as a manual add with the typed title.

✅ Built (2026-12-26). Not yet checked in a browser.

**Outcome (8.3a)**

- `TitleSearchField` takes only Base UI's `input-change`, which covers everything the reader types, emptying the field included. `input-clear` only comes from the list closing.
- Tests: the title stays after a click outside, Tab and Escape, and with an empty list; deleting it still empties it; `AddBookForm` adds a title the search didn't find by hand.

## 8.3b — A scanned book replaces the reader's own document (fix)

Scanning a book the reader already has as a personal document (a private `Book`, from Amazon's Docs tab) adds a second entry. It should match the document and replace it with the public book.

**Cause:** `books/book.service.findExistingBook` leaves private books out of its title-and-author match, and `library.service.previewLookup` and `addBookByIsbn` only look for the shared book in the library. Docs imports already match the other way round (`findOrCreateAmazonDoc`).

1. **Match** the found book against the reader's own documents only (`ownerId = userId`, in their library), in a pure `*.rules.ts`:
   - **Perfect:** the same dedupe key (title and authors' surnames).
   - **Close:** the same normalized title with missing or different authors; or a document title that contains the book's whole title, as file names do ("Fourth Wing - Rebecca Yarros"). When the book has a subtitle, documents holding the title and subtitle win over the rest. A title that may just name a series (one word, or one with a subtitle) only counts as contained when nothing but the author is beside it, so "It" or "The Bridgertons" doesn't match everything.
2. **Perfect match:** used without asking. The found book shows as already in the library, with the document's status, formats and acquired date, and says the document will be replaced by the public book.
3. **Close match:** once the book is found, a dialog asks "This document is a close match. Do you want to replace it?" and shows the document's title and authors. With several, the reader picks one. "Replace" goes on as a perfect match does; "Keep both" adds the book on its own. Nothing is saved until the form is submitted. The chosen document's id goes with the add, and the server checks again that it's the reader's own document.
4. **Replace, on add, in one transaction:** the library entry moves to the shared book (`UserBook.bookId`), so its status, reads, dates, `addedAt` and the reader's own edits stay. The ticked formats are added and the earlier acquired date is kept, as adding again does now. The private `Book` is then deleted.
5. **Both already in the library** (added before this fix): the document is merged into the public entry, which keeps its status, reads and `addedAt` and gains the document's formats and the earlier acquired date. A document with reads of its own is left alone, as `merge-duplicate-docs` does.
6. The document's AI genre, trope and tags go with it; the shared book's are used, and `finishAdd` enriches it if it has none.
7. It covers every add from a provider record: scan, typed ISBN and title search, which share this code.
8. Check that a pending enrichment batch holding the deleted document is still collected without an error.
9. Tests: the match rules (perfect, close, short titles, none), the dialog (replace, keep both, several, axe), service (matched and moved, merged, a document with reads left alone, reads and status kept, formats added, private book deleted, another reader's document never matched, no match leaves things as now), models scoped by `userId`, and the preview's wording.

No schema change.

✅ Built (2026-12-26). Not yet checked in a browser.

**Outcome (8.3b)**

- `library/document-match.rules.ts` (`matchDocuments`): perfect or close, at most five close ones. A book and a document that both have no author are only a close match.
- **Fixed after the user's check (2026-12-26):** "The Bridgertons: Happily Ever After" offered books 1 and 8 of the series and not 9, because only the main title was compared. The subtitle now counts, and two different subtitles are never a perfect match.
- `library.service`: `previewLookup` returns `replaces` (perfect) or `closeDocuments`; `addBookByIsbn` and `addBookFromProvider` take `documentId` and run `replaceDocument` in the add's transaction. Models: `findOwnDocuments`, `findOwnDocument`, `changeUserBookBook`, `book.model.deletePrivateBook` (only the owner's, and only once no entry uses it).
- `new/CloseMatchDialog.tsx`, on `BookDialog` (new `cancelText`): "Replace" or "Keep both"; closing it keeps both. The form's button reads "Replace document".
- Merging into an entry the reader already has drops the document's own edits (cover, authors, pages, topics); its formats and earlier acquired date are kept.
- A pending enrichment batch holding a deleted document is skipped: `collectEnrichmentBatches` ignores a book it can't find, and its writes are `updateMany`.
- **Known limit:** a replaced *close* match isn't remembered, so importing Docs from Amazon again adds that document back, since its title or author doesn't match the public book. A perfect match is recognised by the import.

**Follow-up (2026-12-26): documents that never matched in production**

- **Apostrophes:** "Astrid Parker Doesn't Fail" didn't match `Astrid_Parker_Doesnt_Fail`. `document-match.rules.titleSpellings` finds a document however its file name writes the apostrophe (`Doesnt`, `Doesn_t`, `Doesn_39_t`). Only document matching changed: `dedupeKey` is the same, so no backfill.
- **Numbers in file names:** a one-word title, or one with a subtitle, didn't match a file with a series or copy number ("Eclipse" and `3_-_Eclipse_-_Stephenie_Meyer`). They're now ignored, except right after the title, which can be a sequel ("Dune 2").
- **Documents saved as shared books:** on Supabase, "Delilah Green" is in the library as a *shared* book, with an unused private copy beside it, and only private ones are matched. `prisma/claim-shared-docs.ts` makes such a book private when its only reader has an unused private copy, and deletes the copy. The library entry isn't touched. It previews unless run with `--apply`, and was tested on made-up rows in the browser tests' database.
- ✅ **Run on Supabase (2026-12-26)**, after a backup: `prisma/merge-duplicate-docs.ts` merged 32 documents that were in the library twice, then `prisma/claim-shared-docs.ts --all --apply` repaired 38. `--all` includes shared documents with no private copy, once the list has been checked. "Ancestors of Avalon" was skipped, since both copies are in the library and the private one has a read: its TBR copy is to be removed by hand.
- **Search results:** a result that's one of the reader's documents says "Your document" rather than "In your library", which read as if the published book was already there (`SearchResult.isDocument`).
- ⏳ **Not built:** a book already in the library isn't recognised when the found edition lists another author too, such as a translator ("Silver Tears"), so adding it makes a duplicate. Suggested: ask, as for a close document.

## 8.3c — Hearts on the wishlist (feature)

A heart marks the wishlist books the reader wants most.

1. `UserBook.hearted Boolean @default(false)` (additive migration; a column, so no RLS change). The user applies it locally and on Supabase.
2. **On the shelf:** a heart button on each Wishlist card, so the book's page needn't be opened: outlined when off, filled when on, and a click switches it. Outside the card's link, a real button with `aria-pressed`, named "Mark <title> as most wanted", at least 24px.
3. **On the book's page:** the same button, while the book is on the wishlist.
4. **Order:** hearted books come first on the Wishlist whatever the sort, across pages, with the chosen sort inside each group. That includes the sorts done outside the database (acquired date, length).
5. **Public wishlist:** two lists, each with its own heading: first the books the reader really wants, then the ones they might want. With no hearted books it stays one list with no heading, and an empty list is never shown.
6. **Leaving the wishlist** clears the heart, however it happens: a format added, a move to another list, one book or many.
7. Service and controller: `requireUser`, zod input, update scoped by `{ id, userId }`, Wishlist books only.
8. Tests: model scope, service (cleared on every way out), controller, order across pages, the toggle (keyboard, axe), and the public page with both lists, one, and none.

✅ Built (2026-12-26). Not yet checked in a browser. The user must apply the migration: `npx prisma migrate dev` locally, `npx prisma migrate deploy` on Supabase.

**Outcome (8.3c)**

- `UserBook.hearted`, migration `20261226120000_add_user_book_hearted`. Every model function that writes a status clears it off the Wishlist (`heartFor` in `library.model.ts`), so no move can forget it.
- `common/HeartButton.tsx`, under the "…" menu on Wishlist cards and on the book's page; `library.controller.heartBook` → `heartUserBook` → `updateHearted` (this reader's Wishlist books only).
- Order: `hearted` first in the database's orders, and `hearted-order.rules.ts` for the acquired date and length.
- The public wishlist has two lists, "Really wants" and "Might want". `/privacy` says the most wanted are listed first.

## Open questions

None.

### Answered (2026-12-26)

1. 8.3b: a perfect match is replaced without asking; a close one (a document may have the wrong author) opens a dialog that offers to replace it.
2. 8.3b: when both are in the library they're merged, unless the document has reads of its own.
3. 8.3c: hearted books first, whatever the sort.
4. 8.3c: the public wishlist shows two lists, the really wanted first.
5. 8.3c: leaving the wishlist clears the heart.
6. 8.3c: the heart is on the book's page and on the shelf card, outlined or filled.
