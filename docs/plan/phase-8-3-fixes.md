# Phase 8.3 — Add-book fixes and wishlist hearts

[← Plan overview](README.md)

⏳ Planned (2026-12-26), asked by the user. Fixes first (8.3a, 8.3b), then the feature (8.3c). One step at a time; the open questions are at the end.

**Applies to every step**

- **Build on what's there;** pure logic in a `*.rules.ts`, tested directly. Tests follow the "Directory layout" rule in `AGENTS.md`, coverage stays at 95%.
- Each step ends with `npx tsc --noEmit`, `npm run lint` and `npm test` passing; the user runs `npm run build` at the end.

## 8.3a — The typed title is lost on leaving the field (fix)

On `/books/new`, typing a title that isn't in the results and clicking outside empties the title, so the book can't be added by hand.

**Cause** (reproduced in a component test): the page doesn't reload and the other fields keep their values. When the results list closes without a pick, Base UI's combobox clears its text with the reason `input-clear`, and `TitleSearchField`'s `onInputValueChange` accepts that reason. Clicking outside, Tab and Escape all do it, with or without results.

1. `TitleSearchField`: ignore the clear that comes from the list closing, and keep the reader's own edits, including deleting the whole title.
2. Tests: the title stays after a click outside, Tab and Escape, with results and with none; deleting all the text still empties it; the form then submits as a manual add with the typed title.

## 8.3b — A scanned book replaces the reader's own document (fix)

Scanning a book the reader already has as a personal document (a private `Book`, from Amazon's Docs tab) adds a second entry. It should match the document and replace it with the public book.

**Cause:** `books/book.service.findExistingBook` leaves private books out of its title-and-author match, and `library.service.previewLookup` and `addBookByIsbn` only look for the shared book in the library. Docs imports already match the other way round (`findOrCreateAmazonDoc`).

1. **Match:** when the shared book isn't in the library, look for the reader's own document with the same dedupe key (title and authors' surnames). Only ever their own (`ownerId = userId`).
2. **Preview:** the found book shows as already in the library, with the document's status, formats and acquired date, and says the document will be replaced by the public book.
3. **Replace, on add, in one transaction:** the library entry moves to the shared book (`UserBook.bookId`), so its status, reads, dates, `addedAt` and the reader's own edits stay. The ticked formats are added and the earlier acquired date is kept, as adding again does now. The private `Book` is then deleted.
4. The document's AI genre, trope and tags go with it; the shared book's are used, and `finishAdd` enriches it if it has none.
5. It covers every add from a provider record: scan, typed ISBN and title search, which share this code.
6. Check that a pending enrichment batch holding the deleted document is still collected without an error.
7. Tests: service (matched and moved, reads and status kept, formats added, private book deleted, another reader's document never matched, no match leaves things as now), models scoped by `userId`, and the preview's wording.

No schema change.

## 8.3c — Hearts on the wishlist (feature)

A heart marks the wishlist books the reader wants most.

1. `UserBook.hearted Boolean @default(false)` (additive migration; a column, so no RLS change). The user applies it locally and on Supabase.
2. A heart toggle on Wishlist cards, outside the card's link: a real button with `aria-pressed`, named "Mark <title> as most wanted", at least 24px, filled when on.
3. Service and controller: `requireUser`, zod input, update scoped by `{ id, userId }`, Wishlist books only.
4. Order, public page and what happens when the book leaves the wishlist: see questions 3 to 5.
5. Tests: model scope, service, controller, the toggle (keyboard, axe), and whichever of order and public page is chosen.

## Open questions

Each has a suggested answer, used if the user agrees.

1. **8.3b, a document whose author is missing or different:** it won't match, since title alone can join two different books. Leave it unmatched? *Suggested: yes.*
2. **8.3b, both already in the library** (scanned before this fix): merge the document into the public entry on the next scan, or leave both? *Suggested: merge when the document has no reads of its own; otherwise leave both, as `merge-duplicate-docs` does.*
3. **8.3c, order:** hearted books first on the Wishlist, whatever the sort? *Suggested: yes.*
4. **8.3c, public wishlist:** show the heart to visitors and list those books first? *Suggested: yes, so people know what to give.*
5. **8.3c, leaving the wishlist:** clear the heart when the book gets a format or moves to another list? *Suggested: yes.*
6. **8.3c, where:** also on the book's own page while it's on the wishlist? *Suggested: yes.*
