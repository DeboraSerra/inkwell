# Phase 8.2 — Fixes and small features

[← Plan overview](README.md)

⏳ Planned (2026-12-19), asked by the user. Every open question answered on 2026-12-19. 8.2h added the same day.

**Applies to every step**

- **Build on what's there;** pure logic in a `*.rules.ts`, tested directly. Tests follow the "Directory layout" rule in `AGENTS.md`, coverage stays at 95%.
- Each step ends with `npx tsc --noEmit`, `npm run lint` and `npm test` passing; the user runs `npm run build` at the end.

## 8.2a — Read duration counts both days (fix)

`library/read-label.rules.ts` computes `round((ended − started) / DAY_MS)`, so 13/12 → 16/12 shows "3 days".

1. Count the start and end days: 13/12 → 16/12 is "4 days"; the same day is "1 day".
2. Update `tests/library/read-label.rules.test.ts` (same day, consecutive days, across a month and a year, a DST change).

✅ Built (2026-12-19).

**Outcome (8.2a)**

- `readTimelineEntry` adds one day to the difference, so the first and last days both count; the same day is still "1 day".
- Tests: 13 → 16 December is 4 days, and across a month; the existing cases now expect one more day. Read dates are stored at UTC midnight, so no DST case was needed.

## 8.2b — Tabs scroll on phones instead of wrapping (fix)

`TabsList` on `/books/shelves` and `/settings` uses `flex-wrap`, so on phones the tabs break onto a second row.

1. One row that scrolls sideways (`flex-nowrap overflow-x-auto`, no visible scrollbar), the active tab scrolled into view on load.
2. Keyboard focus still visible (`focus-ring`, inset where clipped); the Playwright reflow check at 320px still passes.

✅ Built (2026-12-19), to check in a browser.

**Outcome (8.2b)**

- `components/common/ScrollingTabsList.tsx` wraps shadcn's `TabsList` (line variant): one row, `overflow-x-auto`, and `active` to bring the active tab into view when it changes. Used by `/books/shelves` and `/settings`. The bottom padding added for the active tab's underline was removed by the user.
- `scrollbar-none` utility in `app/globals.css`.
- Tests: `components/tests/common/ScrollingTabsList.test.tsx` (one row, the active tab scrolled into view, axe).

## 8.2c — Publisher of the chosen edition (fix)

No publisher is stored today.

1. Read the publisher from Open Library (the edition's `publishers`) and Google Books (`volumeInfo.publisher`), cleaned in `metadata/sanitize.ts`.
2. Store it on the catalog `Book` (new nullable `publisher` column, additive migration). It follows the catalog-blanks rule: it fills a blank, never overwrites (`books/catalog-blanks.rules.ts`).
3. Show it in the add form and on the book's page (answered 2026-12-19). Catalog only: the reader can't edit it.

✅ Built (2026-12-19). The user must apply the migration: `npx prisma migrate dev` locally, `npx prisma migrate deploy` on Supabase.

**Outcome (8.2c)**

- `Book.publisher` (nullable), migration `20261219120000_add_book_publisher` (a column, so no RLS change).
- Open Library: `publishers[0].name` on an ISBN lookup, and the matched edition's `editions.publisher[0]` on a search; a work with no matched edition gets none, since its list mixes every edition. Google Books: `volumeInfo.publisher`. Cleaned and capped at 200 characters (`LIMITS.publisher`).
- A new catalog book gets it from its record; a matched one only fills a blank (`catalog-blanks.rules.ts`, `STILL_BLANK` in `book.model.ts`).
- Shown locked in `AddBookForm` for a found book with a publisher (disabled, so never sent), and as "Publisher" on the book's page.
- Books already in the catalog have none until a later add by ISBN or search fills it.

## 8.2d — Confirm button first in dialogs (fix)

`BookDialogs/index.tsx` puts the confirm button first in the markup, but shadcn's `DialogFooter` (`flex-col-reverse sm:flex-row sm:justify-end`) shows Cancel first on phones and confirm last on desktop.

1. The go-ahead button comes first, then Cancel, in every dialog (`BookDialogs`, `EditReadsDialog`, `LiveScanButton`): on the left on desktop, on top on phones (answered 2026-12-19).
2. Alert dialogs keep opening focused on Cancel.

✅ Built (2026-12-19).

**Outcome (8.2d)**

- `BookDialog` (`components/common/BookDialogs/index.tsx`) overrides the footer's `flex-col-reverse` with `flex-col sm:flex-row`, so its confirm button, first in the markup, is on top on phones and on the left on desktop. Every confirm dialog uses it, `EditReadsDialog` included; `LiveScanButton` only has Cancel. The vendored `ui/dialog.tsx` is unchanged.
- Test: the order and the footer's classes in `BookDialog.test.tsx`.

## 8.2e — Amazon Docs get genres and tags (fix)

Docs matched to a shared catalog book are enriched; unmatched ones become private books (`Book.ownerId`), and private books are never enriched by design (`enrichment.service.ts`; `AGENTS.md`: "must not be sent to the AI enrichment without asking the user").

1. Check first which case the missing ones are: shared but never enriched (a bug in the batch path, to fix), or private (the rule). Report the counts.
2. **Private documents are enriched only when the reader asks** (answered 2026-12-19, option c): an "Enrich with AI" action on each private document, on its book page and in the card menu. Never automatic, never in the batch or backlog.
3. Only the title, authors and description are sent, never the file. The result goes on the reader's own private `Book`, so it stays theirs.
4. Through a controller, rate-limited by `AI_ENRICH`; `enrichBook` accepts a private book only from this path, for its owner.
5. Update the private-books rule in `AGENTS.md` and `/privacy`.

✅ Built (2026-12-19), to check in a browser.

**Outcome (8.2e)**

- **Counts (local database, 2026-12-19):** 25 private documents, none with genres (by design). 125 shared imported books with no genre, all waiting in two Message Batches submitted on 2026-11-28 and never collected, since the daily cron doesn't run locally: not a bug. Collecting them needs the cron route called with `CRON_SECRET` before the batch results expire (29 days, about 2026-12-27).
- `enrichment.service.enrichOwnDocument(userId, userBookId)`: the reader's own private document only (another reader's entry is not found, a shared book is refused), rate-limited by `AI_ENRICH`, never in a batch or the backlog. `enrichBook` and it share one path; `saveEnrichment` and `recordFailedAttempt` take an `ownerId` (null for shared books).
- `enrichment.model.findLibraryBookForEnrichment` (scoped by `userId`); `enrichment.controller.enrichDocument` (zod-validated id); `ShelfBook.canEnrich`.
- "Enrich with AI" in `BookCardMenu` (shelf cards and the book's page), only for an unenriched private document, behind a confirmation that says what's sent (title, subtitle, authors, year, pages, synopsis; never the file).
- `AGENTS.md` (private books) and `/privacy` updated; the policy's date is 19 December 2026.
- Tests: the service, the model's owner scoping, the controller, the hook, the menu (shown only when allowed, sent only after confirming) and `canEnrich`.
- **Bulk (asked by the user, 2026-12-19, as a Message Batch):** "Enrich with AI" in the selection bar, next to "Move selected to", shown when the selection holds unenriched private documents, behind a confirmation. `enrichment.service.submitOwnDocumentsBatch` sends the reader's own documents among the selected entries (`enrichment.model.findOwnDocumentsToEnrich`, scoped by `userId`) as one batch, counted once against `AI_ENRICH`; `EnrichmentBatch.ownerId` (migration `20261219130000_add_enrichment_batch_owner`) marks it, and the cron writes its results to that owner's books only. Genres appear when the daily cron collects it, which never happens locally unless the cron route is called. `enrichment.controller.enrichDocuments`.
- **Selected or all (asked by the user, 2026-12-19):** the enrich dialog (`common/BookDialogs/EnrichDocumentsDialog.tsx`, shared by the book's menu and the selection bar) counts the reader's documents still waiting (`countDocumentsToEnrich`, leaving out pending ones) and, when there are more than the selected ones, offers "The N selected" or "All M waiting in your library". "All" sends every waiting document in the library, not only this shelf (`enrichAllDocuments`, `submitOwnDocumentsBatch` with no entries).
- **Fix (2026-12-19):** a document already in a batch the cron hasn't collected no longer shows "Enrich with AI" (`canEnrich` leaves out pending batch ids, looked up by `library.service` only when a waiting document is shown), so it isn't counted in the selection and the "All" choice shows when it should. Locally, 17 of the 25 documents sat in two such batches, which only a call to the cron route collects.
- **One dialog (asked by the user, 2026-12-19):** the book's menu opens the same dialog, offering "This document, “Title”" (enriched at once) or "All N waiting in your library" (one batch); `useBookActions.enrich(all)`.

## 8.2f — A public wishlist link (feature)

1. **A switch in `/settings` and on the dashboard:** "Make your wishlist public?", with a tooltip (`TapTooltip`): "Only people with the link will have access to your wishlist". Turning it on creates the link, shown with a copy button; turning it off revokes it (answered 2026-12-19).
2. **The link:** one per reader, an unguessable random token; turning it off and on again makes a new one, so an old link stops working.
3. **A public page, `/wishlist/<token>`:** read-only cover, title and authors only (answered 2026-12-19). No user id, email, dates, formats or other lists. `noindex`, and added to the proxy's public pages.
4. Data per user, never on `Book`; a migration with row-level security on any new table.
5. Rate-limited, with tests for a wrong or revoked token, and `/privacy` updated.

✅ Built (2026-12-19), to check in a browser. The user must apply migration `20261219140000_add_user_wishlist_token`.

**Outcome (8.2f)**

- `User.wishlistToken` (nullable, unique): a column rather than a new table, so no RLS change. 24 random bytes as base64url (32 characters), stored as is so the link can be shown again; it opens only a read-only list.
- New module `src/server/wishlist/`: `wishlist.rules.ts` (`isShareToken`, `wishlistPath`), `wishlist.model.ts` (scoped by `userId`; the public list selects only cover, title and authors, and leaves out private books), `wishlist.service.ts` (`setWishlistPublic`: on keeps or makes a token, off forgets it; `getPublicWishlist`: not found for a malformed, wrong or revoked token, counted against the owner with a new `WISHLIST_VIEW` limit of 120 a minute), `wishlist.controller.ts`, `wishlist.schema.ts`. Types in `types/wishlist.type.ts`.
- `components/pages/settings/Profile/WishlistShareSwitch.tsx`: the switch, its tooltip, and the link with a copy button (selected instead on plain http). In `/settings`, on the Profile tab (`settings/Profile/`), which welcomes the reader by name, or by email without the provider. The Wishlist shelf has a button to it (`shelves/WishlistShare.tsx`), reading "Share your wishlist" or "Make wishlist private"; not on the dashboard (changed by the user). The link stays on one line and scrolls sideways with no visible bar.
- `app/wishlist/[token]/page.tsx` with `components/pages/wishlist/PublicWishlist.tsx`: no sign-in, `noindex`, and `no-referrer`, so the token never reaches a cover host. The proxy lets `/wishlist/` through (`PUBLIC_PREFIXES`).
- The page is titled with the owner's name, or their email before the "@" when they have none (`ownerDisplayName`), and each title has an external-link icon to a Google search for the book (title and authors), in a new tab.
- `/privacy` has a "Sharing your wishlist" section; `AGENTS.md` lists the new public page.
- Tests: rules, model scoping, service, controller, the switch (on, off, copy, fallback, error, axe), the page, settings and dashboard. Not in the Playwright checks yet, since a link needs a token in the test database.

## 8.2g — Date picker for full dates (feature)

`PartialDateField` takes typed day, month and year.

1. Add a calendar button that fills all three parts. Typing a month or year alone still works.
2. Uses shadcn's date picker (answered 2026-12-19): `npx shadcn add calendar popover`, which brings `react-day-picker`. Keyboard accessible, with axe tests.

## 8.2h — Acquired date defaults to today (feature)

Asked by the user on 2026-12-19. In `AddBookForm`, the "Acquired" field shows once a format is ticked, and is empty.

1. When adding a book, ticking a format fills the acquired date with today (the reader's calendar day, day precision), only when the field is empty and the reader has no `UserBook.acquiredAt` for this book yet.
2. A book already in the library keeps its stored date (shown, never replaced); a date the reader typed or cleared isn't overwritten by ticking another format.
3. Unticking every format leaves the field as it is (it hides, as now).
4. Edits from the shelf dialog aren't affected, and imports keep Amazon's purchase date.
5. Tests: the form (empty → today on the first format, an existing date kept, a typed date kept), and axe.

## 8.2i — No acquired date: sort by the added date (fix)

Asked by the user on 2026-12-19: for sorting only.

1. The "newest purchase" sort (TBR and Owned, `acquired-desc` / `acquired-asc`) orders by `acquiredAt`, else `addedAt`, instead of putting books with no date last (`library.model.ts`, `nulls: "last"`).
2. Nothing is stored or shown differently: `acquiredAt` stays empty, and the book's page keeps its "Added" row, so the domain rule in `AGENTS.md` holds.
3. Prisma's `orderBy` can't order by `COALESCE("acquiredAt", "addedAt")`; the shelf query orders its ids with a `$queryRaw` (scoped by `userId`) or a generated column, whichever keeps the existing filters simpler. Decided when built.
4. Tests: books with and without an acquired date mixed in both directions, and the model's `userId` scoping.

## Open questions

None.

### Answered (2026-12-19)

1. Publisher shown in the add form and on the book's page.
2. Publisher is catalog only.
3. Confirm on the left on desktop and on top on phones, then Cancel.
4. Private Amazon documents: enriched only when the reader asks, per document.
5. A switch in settings and on the dashboard, with a tooltip, a copy button and the link handled by the app.
6. Cover, title and authors only.
7. shadcn's date picker.
