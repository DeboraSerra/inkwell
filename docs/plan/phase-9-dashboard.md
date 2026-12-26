# Phase 9 — Dashboard

[← Plan overview](README.md)

⏳ Planned. Asked by the user on 2026-11-21, to come before Phase 11. It replaces the "Welcome" placeholder at `/` (`src/app/(app)/page.tsx`). Phase 11's journal UI later adds the quick "log progress" and goal progress to this page rather than building a second dashboard.

**Applies to every step**

- **A new `stats` module** in `src/server/stats/`: `stats.model.ts` (grouped Prisma queries, every one filtered by `userId`), `stats.rules.ts` (pure bucketing: years, genres, formats), `stats.service.ts`. No mutations, so no controller. The page calls the service; types go in `src/types/stats.type.ts`.
- **Counts are computed on each request, never stored,** like goal progress.
- **Dates are UTC calendar dates.** "This year" is the UTC year.
- **Each section is its own Server Component** under `components/pages/dashboard/`, so a slow query doesn't hold up the rest (wrapped in `<Suspense>`), and each has an empty state for a new reader.
- **Mobile-first:** one column on phones, a two-column grid from `md`.
- Tests in `src/server/tests/stats/`: rules directly, the service with the model mocked, the model with the recording fake asserting `userId` scoping.

## Before 9.0 — Pages on cards and sort by length

✅ Built on 2026-11-28, asked by the user before starting 9.0.

**Outcome**

- Shelf cards show the page count ("320 pages"), the reader's over the catalog's, and nothing when unknown.
- Two new orders on every shelf: "Length: shortest first" and "Length: longest first" (`?sort=length-asc|length-desc`). By pages only; books with no page count go last either way, newest added first. Ordered in memory like the read-date orders (`library/length-order.rules.ts`, `library.model.listUserBookLengths`), since the database can't order by the reader's count over the catalog's.

## Before 9.0 — Shelf filters out of the URL

✅ Built on 2026-11-28, asked by the user: a reload of the shelves page starts clear of search and filters.

**Outcome**

- Only `?shelf=` is in the address. Search, formats, genres, tropes, sort, page and page size live in `BooksContext` (`showShelf`, `prepareShelf`), so a reload clears them, while moving around the app and back (the layout stays mounted) keeps them. Old links with `?q=`, `?sort=` and so on are ignored.
- Switching shelf keeps the search, filters and page size, and opens on that shelf's default order and first page, as the tabs did. "View the shelf" after a lookup opens it clear.
- Deviations: Back no longer undoes a filter or search, since they make no history entries. No `sessionStorage` was needed, since the context outlives page changes. Pagination links all point at the shelf itself (a new tab opens page 1). The search form's no-JavaScript fallback (hidden fields, `GET`) is gone, since the URL no longer carries the search.
- Books per page is still remembered in the `shelfPerPage` cookie.

## 9.0 — Book details (a page)

Asked by the user on 2026-11-22, as the first step of this phase, so the dashboard's books (9a) can open one. Numbered 9.0 so the later steps keep their letters.

1. **One place to see everything about a book in the library:** cover, title, subtitle, authors, synopsis, pages or audiobook length, ISBN, genre, trope and tags, formats, status, read history (every `ReadThrough`, rereads included), the acquired and added dates, and where it came from.
2. **Opened from** a shelf card (its title, and the card menu) and from the dashboard; its actions are the card's (mark as, formats, edit, delete), reusing `useBookActions`, `BookCardMenu`'s dialogs and `AddBookForm` for editing.
3. **Data:** a service read by `userId` and `UserBook` id (`library.service`), returning the reader's values over the catalog's as the cards do; another user's book or an unknown id is "not found".
4. **Accessibility from the start:** a page has its own title and `<h1>`; a dialog is named by the book's title, and focus returns to what opened it. The axe checks (component test and `e2e/a11y.spec.ts`) and the keyboard spec cover it.
5. **Tests:** the service and model (scoped by `userId`, not found), the component (each detail, empty ones left out), and a test of each way in.

✅ Built on 2026-11-28 (checks below still to do signed in).

**Decided:** a page at `/books/<UserBook id>` (the id alone, no slug: titles aren't unique and slugs garble punctuation and accents). On a phone the cover, title and actions come first; the synopsis is folded to four lines with "Show more".

**Outcome**

- `app/(app)/books/[book]/page.tsx`: checks the id's shape, then `library.service.getBookDetails` (by `userId` and id; another reader's book or an unknown id is Next's 404). The title is the book's (`generateMetadata`, read once per request with React `cache`).
- `components/pages/books/details/`: `index.tsx` (header, Synopsis, a Details list that leaves empty ones out, every read latest first, "Back to shelves") and `Synopsis.tsx`. Reads show as a timeline (`ReadsTimeline.tsx`), newest first by when each happened (its start, else its end; `read-order.rules.sortReadsByTime`), so the current read isn't put first just for being open: a badge (Reading, Finished, DNF), the dates written out (`read-label.rules.readTimelineEntry`, `formatLongDate`) and the days it took when both days are known.
- Ways in: the whole card is a link to the page (the user's choice), with the checkbox and pills keeping their clicks off it (`CardPill.keepOffCardLink`) and a tap on a cut-off title still showing it in full; only the checkbox selects. The dashboard's link waits for 9a.
- Actions: the card's `BookCardMenu`, with `onPage`; `useBookActions` takes `onChanged` (the page calls `router.refresh()`) and `onRemoved` (back to the shelf), and works without a shelf selection. "Moved to …" now compares with the book's own list rather than the shelf showing, so the page (and Owned) say "Changes saved." for an edit that doesn't move the book.
- Moved to `components/common/`, since two pages use them: `BookCardMenu.tsx`, `BookDialogs/`, `formats.tsx` and `topics-context.tsx` (tests moved to `components/tests/common/`).
- `listShelfPage` and `getBookDetails` share `toShelfBook`.
- Back (2026-11-28, changed by the user): "Back to shelves" is now a "Back" button (`router.back()`), returning to whatever page opened the book (a shelf or the dashboard); a delete goes back the same way. With no earlier Inkwell page in the tab (a new tab, a bookmark, a reload), it goes to the last shelf instead (`BooksContext.canGoBack`).
- Fix (2026-11-28, found by the user): "Back to shelves" went to TBR, since a book's address has no `?shelf=`. `BooksContext` now reads the shelf from the address only on `/books/shelves`; elsewhere it keeps the last shelf and its view (and doesn't reload), and `showShelf` from another page always navigates. A shelf reached by its address alone (a tab is a plain link) now becomes the kept shelf too; before, opening a book from a tab's shelf still went back to TBR.
- Fix (2026-11-28, found by the user on the page's timeline): moving a DNF book to Reading reopened the DNF read, erasing its outcome and end date. It now opens a new read, as a reread does, so the DNF stays in the history (`status.rules` `DNF → READING: "open"`); the move dialog starts the new read today. The `"reopen"` change and `read-through.model.reopenReads` are gone, and `findChangeableReads` loads only open reads. DNF reads reopened before this fix can't be recovered.
- Edit read dates (2026-11-28, asked by the user): an "Edit" link in the Reads section opens `EditReadsDialog.tsx`, one form with every read's start and end (Stopped for DNF; no end for the current read). `library.controller.editBookReads` → `read-dates.schema.parseReadEdits` → `library.service.editReadDates` (only this reader's reads of this book; a blank date clears it). Its + ("Add another read", as in the edit dialog) adds an earlier finished read; one left empty adds nothing. Each finished or DNF read, and each added one, has a delete (trash) button; deletes happen on Save (`read-through.model.deleteBookReads`, never the current read, which ends by moving the book). An exception to the AddBookForm rule, recorded in AGENTS.md.
- DNF date (2026-11-28, asked by the user): a single move to DNF records the reader's calendar day as the DNF read's end (`useBookActions` sends it, `changeStatusSchema.today` drops a bad or future day, `updateStatus`'s `today`). The timeline shows "Stopped <date>". Bulk moves still record no date.
- Tests: the service (reader's details over the catalog's, reads latest first, blanks left out, not found), `readHistoryLabel`, the page component (each detail, empty ones left out, axe), `Synopsis`, the menu's two forms, the title link; `e2e/a11y.spec.ts` ("book page") and `e2e/keyboard.spec.ts` (Tab through, Escape on Actions, 320px). **The e2e specs weren't run here** (they need the emulator and the server).


## 9a — Currently reading

1. Books with status `READING`, newest started read first (the latest `ReadThrough.startedAt`, then `addedAt`).
2. Cover, title and authors (changed by the user on 2026-11-28: no formats or start date); each links to the book's page. Reading progress is the next step (9a1).
3. Show up to 6, with "See all" linking to `/books/shelves?shelf=reading`.
4. Empty state: a link to the TBR shelf.

✅ Built on 2026-11-28 (to check signed in).

**Outcome**

- `src/server/stats/`: `stats.model.listReadingBooks` (by `userId`, status `READING`), `stats.rules.sortByLatestStart`, `stats.service.listCurrentlyReading` (up to 6, with the total; the reader's authors and cover over the catalog's). Types in `src/types/stats.type.ts`.
- `components/pages/dashboard/CurrentlyReading.tsx`: a Server Component, rendered by `Dashboard` inside `<Suspense>` (`ReadingNowSkeleton` meanwhile). `Dashboard` is a Server Component too (changed with the user, 2026-11-28): it reads the name from `requireUser()` and the guide's cookie itself, so `/` just renders it. Each book links to its page (`/books/<id>`); "See all" (with the count when more than 6) opens the Reading shelf; with none, a link to TBR.
- Deviation: "newest started" uses the current read's start (the open read, else the latest by its dates), not the latest start of any read, so an earlier read restarted without a date doesn't jump ahead.
- Tests: the rule, the service (order, reader's details, the limit), the model's `userId` scoping, and the component (each detail, empty state, axe).

## 9a1 — Reading progress

Asked by the user on 2026-11-28: each book in "Currently reading" shows how far into it the reader is.

1. **Progress per book** on the current read (the open `ReadThrough`), so a reread starts again from zero.
2. **Shown on the dashboard** under the authors: a bar and a label ("120 of 320 pages", "45%", "3 h 10 min of 9 h"), and nothing when no progress has been logged.
3. **Set from the book's page** (and the dashboard, see open question 9): a small form through a controller, validated with zod (not above the book's length, not negative).
4. **Data:** stored per user and per read, never on `Book`; a new migration with row-level security on any new table. Computed percentages are never stored.
5. **Tests:** the rule that turns progress into a label and a percentage, the service (only this reader's open read), the model's `userId` scoping, the schema, and the component (with and without progress, axe).

✅ Built on 2026-12-26 (to check signed in, with its migration applied).

**Asked by the user on 2026-12-26:** four ways to track (page, percentage, time listened, time remaining), dashboard cards like Fable's with the whole cover and the formats under it, and keeping the days a book was read with how much was read each day.

**Outcome**

- `ReadingSession` (migration `20261226200000_add_reading_sessions`, with RLS): one row per update, with only the day and how far into the book the reader was, as a percentage (decided by the user, 2026-12-26: converting pages and times is the backend's job, not the database's). `readThroughId` is set to null when its read is deleted (a book moved back to TBR), so the days read are kept.
- `src/server/journal/`: `progress.rules.ts` (measures by format, percentages, and `readingDays`, kept for the calendar), `progress.schema.ts`, `reading-session.model.ts`, `journal.service.ts` (`trackProgress`, `markRead`, `saveLogDay`, `listLogBooks`), `journal.controller.ts`. Phase 11 builds on it.
- Pages for an ebook or physical book, the two times for an audiobook, a percentage always; all four for a book with no format. A missing page count or audiobook length can be typed in the form.
- Rebuilt the same day after Fable's screens (sent by the user). `common/TrackProgress.tsx`: "Track progress" opens the form in place: "96 / 351" with a menu beside it (Pages, Percentage, Time listened, Time remaining) that converts the number, both numbers editable, "Mark as finished", and "Update". On the dashboard only. **The book's page shows no journal information** beyond the number of reads and their dates (decided by the user, 2026-12-26: book details and the book's journal are separate); the Progress section first built there was removed.
- The way each book was tracked last is remembered (asked by the user, 2026-12-26): `UserBook.trackBy`, migration `20261226210000_add_user_book_track_by`, saved by "Update". The tracker opens on it. Only this preference is stored; progress stays a percentage.
- A corrected page count or audiobook length is saved on the reader's copy; past days keep their percentages. "Mark as finished" records 100% and moves the book to Finished, dated that day, in one transaction.
- The dashboard card (`dashboard/CurrentlyReading/`, split up by the user), reworked on 2026-12-26 as they asked:
  - **Streak** (`Streak.tsx`, `stats.service.getReadingStreak`, `stats.rules` `latestStreak` / `currentStreak` / `lastSevenDays`): days in a row with something read, worked out from `ReadingSession.date` and never stored. A day not read yet doesn't end it; a whole day missed does. It shows with no book being read too. "Today" is the reader's own day (`hooks/useToday.ts`).
  - **"I read today" first, then "Track progress"** (`TrackProgress.tsx`), for each book each day. The first click records the day (`journal.controller.markReadToday` → `journal.service.markRead`, a session at the percentage the reader was already on, once per book and day). Every book read on a day is kept, for the calendar.
  - **Carousel** (shadcn's `ui/carousel.tsx`, `embla-carousel-react` 8.6.0): one whole cover at a time with the edges of the ones either side, and the one in the middle is the one tracked. The last slide, "Add a book", opens the TBR and is the only one with nothing being read. Tab stops at the active slide and the arrow keys change it. A book with no real cover (none, one that doesn't load, a single pixel, or one of Amazon's generic icons under `/images/G/`) shows the placeholder with its title on it, on the dashboard only (`BookCover`'s `title`).
  - Clicking a cover picks it and opens a menu: "Open reading list", "Open book details".
- **Edit streak log** (asked by the user, 2026-12-26; their video of Fable couldn't be opened, so it follows their description): the "…" beside the tracking button (`StreakMenu.tsx`) opens a calendar of the days read (`StreakLogDialog.tsx`); picking a day up to today opens its books (`LogBookDialog.tsx`, on the shared `BookDialog`). One list with checkboxes and a search: the books read that day first (whatever list they're on now), then Reading, then TBR. Nothing changes until Save, which saves everything in one transaction (up to 20 changes) and goes back to the calendar. `journal.controller` `loadLogBooks` / `saveLogDay` → `journal.service` `listLogBooks` / `saveLogDay` (`markRead`, `unmarkRead`).
  - An added day is saved at the percentage the reader had reached by then (0% before any), so a past day never changes today's progress. Once per book and day.
  - A TBR book moves to Reading, started on that day. Logging a day before a read's start moves the start back to it, so it's always the earliest day read; an unknown start stays unknown.
  - Unticking a book deletes its updates from that day, progress included. If the current read started that day, its start moves to the next day read, or stays when there's none. The book stays on its list.
- How much was read in a day is worked out, not stored: where the day ended less where the read's day before it ended. So the first update counts everything up to it, and a book marked Finished without a last update leaves its last stretch out.
- A document with days read isn't deleted when merging it with the public book (8.3b), as one with reads isn't.

## 9b — Books read by year (chart)

1. One bar per year: the number of `ReadThrough` rows with `outcome = FINISHED` and an `endedAt` in that year, so a reread counts again (as the `BOOKS` goal will).
2. A year-only or month-only `endedAt` still counts in its year.
3. Finished reads with no date (bulk moves) are left out of the bars and shown as one line under the chart: "N finished books have no date".
4. Years with no reads between the first and the last show as zero, so gaps are visible.

## 9c — Books read by genre this year (chart)

1. The reads counted in 9b for the current year, grouped by the book's genre: the reader's own when `genreEdited` is set, otherwise the catalog's (`library/book-topics.rules.ts`), shared in a rule rather than repeated.
2. Books with no genre go into "No genre".
3. A horizontal bar chart, sorted by count; genres past the top 8 fold into "Other".
4. Empty state when nothing has been finished this year yet.

## 9d — Using the extension

1. A short card: what the extension does (imports the Kindle library into the ebook TBR), then three steps: install it, create a token, open Amazon's "Manage Your Content and Devices" page and click the extension.
2. **Install link:** the Chrome Web Store address, from a new `NEXT_PUBLIC_EXTENSION_URL` variable (documented in `.env.example`). Until the extension is published (Phase 12) the link is hidden and the card says to load it unpacked.
3. **Token link:** `/settings?tab=tokens`. The settings tabs don't read the URL yet, so `components/pages/settings/index.tsx` gets a `defaultValue` from `searchParams.tab` (`profile` or `tokens`, anything else falls back to `profile`).
4. The card can be dismissed, and comes back from a link in settings (see open question 5).

✅ Built on 2026-11-28 (to check signed in).

**Outcome**

- `components/pages/dashboard/ExtensionGuide.tsx`, in the dashboard's first slot: what the extension does and three steps (install, or load unpacked while `NEXT_PUBLIC_EXTENSION_URL` is empty or not `https://`; "Create a token" → `/settings?tab=tokens`; Amazon's Manage Your Content and Devices page, on amazon.com).
- Dismiss: the card's ✕ calls `dashboard/dashboard.controller.hideExtensionGuide` (httpOnly `extensionGuide=hidden` cookie, a year), with a toast saying where to bring it back. When hidden, Settings → Extension tokens shows "Show the extension guide on the dashboard" (`showExtensionGuide`: clears the cookie, opens `/`). Cookie name and parsing in `dashboard/extension-guide.rules.ts`; `Dashboard` reads the cookie and the store address.
- Deviation: a small `src/server/dashboard/` module (rules and controller) holds the cookie, since `stats` has no mutations.
- Settings opens on `?tab=` (`profile` or `tokens`, anything else Profile).
- Tests: the rules, the controller, the card (steps, unpacked vs store, dismiss, axe), the settings tab, and the Tokens link.

## 9e — Books added per year, by type (chart)

1. A stacked bar per year, one segment per format (ebook, physical, audiobook, and "not owned" for the wishlist). A book owned in two formats counts once in each (see open question 3).
2. The year comes from `acquiredAt`, falling back to `addedAt` when it's unknown (see open question 2). The two dates stay separate in the data; this is only how the chart picks one.
3. A total per year above each bar.

## 9g — Book suggestions

⏳ Planned, open questions 10–14 pending. Asked by the user on 2026-12-19: the dashboard suggests books.

1. **A "Suggested for you" section** on the dashboard: a few books, each with its cover, title, authors and a short reason ("You finished 4 enemies-to-lovers fantasies this year").
2. **Where they come from** (open question 10): the reader's own TBR, books outside the library, or both.
3. **Based on** what the reader finished and rated well, their genres, tropes and tags, and what they gave up on (DNF), never another reader's data.
4. **Acting on one:** open its book page (for a TBR book), or add it to the wishlist or a list (for a new book), through the existing controllers.
5. **Cost and speed:** if Claude is used, suggestions are worked out once and cached per reader (refreshed daily or on request), never on every page load, and rate-limited.
6. **Data:** per user, never on `Book`; a migration with row-level security on any new table. `/privacy` is updated if reading data goes to Anthropic.
7. **Tests:** the rules that pick and rank, the service (only this reader's data), the model's `userId` scoping, and the component (with suggestions, empty state, axe).

## 9f — Closing

1. `/privacy` doesn't change (nothing new is collected or sent).
2. Check every section signed in, on a phone width and a desktop width, with an empty account and with the real library.
3. Mark the phase done here and in `README.md`, with an "Outcome" section.

**Done when**

- A book's details open from a shelf card and from the dashboard, with its actions, and pass the axe and keyboard checks.
- `/` shows the five sections with real data and sensible empty states.
- The stats tests pass, including rereads, undated reads, year-only dates, reader-edited genres and multi-format books.
- `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` pass.

## Open questions

0. **Book details (9.0): a page or a dialog?** Decided on 2026-11-28: a page at `/books/<id>`, cover, title and actions first on a phone, the synopsis folded.

1. **Chart library.** None is installed. Recommended: shadcn's `chart` component (`npx shadcn add chart`), which brings `recharts` as a dependency and uses the theme tokens. The alternative is hand-written SVG bars with no new dependency. Which one?
2. **"Added per year": which date?** `acquiredAt` (when you got the book, Amazon's purchase date) with `addedAt` as fallback, or `addedAt` alone (when it entered Inkwell, which puts the whole Kindle import in one year)? Recommended: `acquiredAt`, falling back to `addedAt`.
3. **"Per type": format or source?** Format (ebook / physical / audiobook / not owned) or how it was added (Amazon import, search, ISBN, manual)? And should a book in two formats count in both? Recommended: format, counting in each.
4. **Which shelves count in "added"?** Every book, or only owned ones (leaving the wishlist out)?
5. **Extension card:** Decided on 2026-11-28: dismissible, remembered in a cookie, back from a link in settings.
6. **Chart ranges:** every year since the first read, or the last N years (and how many)?
7. **Progress (9a1): what's measured?** Decided on 2026-12-26: page, percentage, time listened or time remaining, by format. Pages, a percentage (Kindle shows one), or either, chosen per book? Audiobooks by time listened? Recommended: pages when the book has a page count, otherwise a percentage; time for audiobooks.
8. **Progress (9a1): where is it kept?** Decided on 2026-12-26: a sessions table, each update a dated row holding only a percentage. A column on `ReadThrough` (the latest value only), or the start of Phase 11's reading sessions now (each update a dated row, progress being the latest)? Recommended: Phase 11's session table, so the history isn't lost and the journal builds on it rather than migrating.
9. **Progress (9a1): where is it updated?** Decided on 2026-12-26: on the dashboard only (first both; the book's page stays free of journal information). On the book's page only, or also straight from the dashboard card (a quick "update progress")?
10. **Suggestions (9g): from where?** Only books already on the TBR ("what to read next"), new books to discover, or both in two rows?
11. **Suggestions (9g): how are they picked?** Plain rules on genres, tropes and tags (free, instant), Claude (better reasons, a cost per refresh), or rules first with Claude writing the reasons? Recommended: rules for the TBR; Claude only for new books.
12. **Suggestions (9g): new books from where?** Open Library and Google Books searches by the reader's genres and authors, or Claude's own knowledge checked against them so only real books are shown?
13. **Suggestions (9g): dismiss and refresh?** Can the reader hide a suggestion ("not interested") so it never comes back, and ask for new ones?
14. **Suggestions (9g) and the AI librarian (Phase 16):** keep them separate, or let the librarian explain or extend the dashboard's suggestions later?
