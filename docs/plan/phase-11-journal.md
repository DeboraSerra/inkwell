# Phase 11 — Journal

[← Plan overview](README.md)

✅ Closed (2026-12-28). What to do on Supabase is in [11n3](#11n3--the-users-checks-and-closing). 11a, the notebook, 11b, recording the TBR, 11c, 11d and 11e1 ✅ built (2026-12-27), 11e2 ✅ built (2026-12-28), so 11e, the reading tracker, is finished (11e3 was dropped), and 11f1 to 11f5 ✅ built (2026-12-28). Planned again on 2026-12-27 from the user's ideas, replacing the first draft (what was kept from it is under "From the first plan"). Reordered on 2026-12-27 so each spread is completely done before the next one starts. 13 steps in 52 substeps, each written as a step of its own and done one at a time. A step's open questions are asked when it starts, before its first substep.

Goal: a reading journal that looks and feels like a paper one: a dotted, cream notebook whose pages turn, with a page for each of the user's sections, filled from what Inkwell already knows and written in where it doesn't.

## Decided (2026-12-27)

- **It looks like a book journal:** yellowish white, dotted paper, with pages that turn. Motion was tried and not chosen (11a5).
- **One notebook per year.** Each year is its own notebook, with a way to open past ones. A review is in the year its read ended.
- **The sidebar's "Journal" group links to each section.**
- **Sections:** reading list, book reviews with their rating, reading tracker, reading statistics, TBR tracker, series tracker, reading mosaic, book of the month and of the year battle, book matrix, and reading challenges. "Book rating/book review" and "Book reviews" are one section.
- **Clicking a book in the reading list** turns the notebook to its review.
- **Collages:** the cover, quotes and built-in decorations first; the reader's own photos in a later step.
- **Reading mosaic:** a square per book, in four triangles colored by month, days, pages and genre (11f).
- **Book matrix:** every book against every other, with the wins counted, to rank them (11h).

## What's there and what's missing

| Section | Already stored | Missing |
|---|---|---|
| TBR tracker | acquired and added dates, read starts, and what enters and leaves the TBR (11b) | nothing |
| Series tracker | nothing | the series tracked each year, and their books |
| Reading tracker | percentage per day (`journal/progress.rules.readingDays`) | nothing |
| Reading mosaic | finished reads, their dates, pages and genre | nothing |
| Challenges | titles, genres, tropes, finished books | the challenges and what fills each square |
| Battles | finished books by month | the reader's picks |
| Book matrix | finished books, and the books of the month (11h1) | the winner of each pair |
| Reading statistics | everything (`stats.service`) | an end date on the yearly functions |
| Book reviews | cover, authors, genre, year of the edition, pages, formats, read dates | rating, review, quotes, original language, year first published |
| DNF graveyard | title, read dates, reading progress | the epitaph |
| Reading list | title, authors, read dates | stars |

## How every substep works

Each one below is a full step: it can be started, checked and committed by itself, and leaves the app working. What's said here isn't repeated in them.

- **One spread at a time (asked by the user on 2026-12-27):** nothing of a spread is left for a later step. A link to a spread that isn't built yet is added by the step that builds that spread, never left as a gap.
- **Before code:** read the step's intro, ask its open questions if this is its first substep, and check the user's own changes.
- **Reads and changes:** pages call `requireUser()` and a service; every change goes through a server action that authenticates and validates with zod. All queries filter by `userId`.
- **New tables** come in a migration that only adds, with row-level security in it, and are deleted with the account. The user applies it on Supabase before deploying.
- **A reader's value goes over the catalog's,** and nothing is guessed: an unknown detail is left empty or said to be unknown.
- **Where things go:** pages in `components/pages/journal/<section>/`, hooks in `src/hooks/`, client logic in `src/lib/`, types in `src/types/`, backend in `src/server/<module>/` with its rules pure.
- **Accessibility:** works by keyboard, at 320px and with zoomed text; nothing by color alone; axe in the component tests.
- **Empty and loading:** each page has a text for a year with nothing in it, and a skeleton as tall as what it holds.
- **Tests** listed are what's special to the substep, on top of the usual ones (scope by `userId`, refused input, axe).
- **To finish:** `tsc`, lint, Knip and all tests pass; it's looked at in a browser at 320, 390 and 1280; the plan gets an Outcome; the user gets a commit message.

## 11a — The notebook

The notebook itself, before any section. Questions 1–3 first.

**A section appears in the notebook, the contents and the sidebar only once it's built,** so there are never links to empty places. The list grows with each step.

### 11a1 — The paper

- **Build:** one page of cream, dotted paper at `/journal/<year>`, with a heading and sample text.
- **Paper:** the dots are a CSS background, with no image, 18px apart, chosen by the user over 24px and 12px, so only every third line of writing sits on a row of them. It stays cream in dark mode.
- **Colors:** a `.notebook` scope in `globals.css` redefines the theme's tokens (text, muted text, borders, fields, focus ring, chart colors), so existing components work on it unchanged. Dialogs and menus opened from it keep the app's theme.
- **Font:** as answered in question 2, loaded with `next/font`.
- **Tests:** contrast of each token on the paper (4.5:1 for text, 3:1 for the rest).
- **Done when:** the page looks the same in light and dark mode, and a button, a field, a switch and a chart are readable on it.

**Outcome (2026-12-27):** ✅ built. `components/pages/journal/Paper.tsx` is the page, with titles in Caveat and the rest in Geist, loaded only in the journal. The colors are `.notebook` in `globals.css`: the light theme's, with its own where the paper needs them. The app is always in dark mode, so the `dark:` styles are switched off inside the notebook. Contrast is checked by `paper-contrast.test.ts`; field borders and all five chart colors are at least 3:1. Looked at in Chrome at 320, 390 and 1280 with buttons, fields, switches and chart colors. A year outside the reader's is already "not found". Nothing links to it yet (11a4).

### 11a2 — Pages and the contents

- **Build:** the list of sections, a contents page, and Previous and Next buttons that move between pages, with no animation.
- **Addresses:** `/journal/<year>/<section>`, with `/2`, `/3`… for a section's further pages. `/journal` goes to this year. An unknown section, or a year outside the reader's, is "not found". The years are the sidebar's (`stats.service.getJournalYears`, 11a4).
- **Where:** `src/lib/journal-pages.ts` (pure): the sections in order, their names and addresses, and what comes before and after a page.
- **Accessibility:** each page is a region named by its heading. The buttons name where they go ("Next: Reading list"), and are left out at the first and last page.
- **Tests:** the order, the ends, addresses, and not-found cases.
- **Done when:** every page can be reached from the contents and with the buttons, and a reload stays on it.

**Outcome (2026-12-27):** ✅ built. `lib/journal-pages.ts` has the ten sections in order, each with `isBuilt`, and works out a year's pages, their addresses and the ones beside each. The route is `/journal/[year]/[[...page]]`, and `/journal` goes to this year. **While developing, sections still to be built are there as blank pages,** so there is something to turn; deployed, they're left out and are "not found". Set `isBuilt` when a section's page is done. A section's first page has no number, so `/2026/reviews/1` is "not found". Previous and Next are links under the paper, with `nativeButton={false}` (chosen by the user), so screen readers call them buttons. No section has more than one page yet (11a3).

### 11a3 — Two pages side by side

- **Build:** a spread with a spine between two pages when the notebook is wide enough, by its own width and not the screen's; one page otherwise.
- **Moving:** by spreads when there are two, by pages when there's one. A link to a page opens the spread it's in. Changing the window's size keeps the page.
- **Long sections:** a list says how many lines fit a page, and the rest goes on to numbered pages. A page still grows with its content, so zoomed text is never cut off.
- **Tests:** which pages share a spread, odd numbers of pages, moving in each mode, and a list of exactly one page and one more line.
- **Done when:** at 1280 there are two pages, at 390 one, with nothing cut off at 200% zoom.

**Outcome (2026-12-27):** ✅ built. Two pages show where the notebook is at least 56rem wide (`@4xl`, a container query), and CSS alone chooses, so both pages of a spread always come from the server. Spreads are the pages two by two from the contents, so Book of the month faces the Book matrix. The last page faces a blank one. Of the two, the page in the address has the `h1`. `openPage` gives the page, its spread and what's beside each. `linesByPage` cuts a long list into pages, first used by the reading list (11k1). Measured in Chrome at 320 to 1280 and with 200% zoom and text: nothing cut off, no sideways scrolling.

### 11a4 — Links to the sections

- **Build:** the sidebar's "Journal" group with a link per section, for this year, and "Journal" in the phone tab bar, which opens this year's cover.
- **Where:** `layout/Sidebar/Content.tsx` and `MobileTabBar.tsx`, from 11a2's list. The tab bar keeps five items: Journal takes the Librarian's place, which is in "More" (chosen by the user).
- **The current section is marked** (`aria-current`), also in a past year's notebook or on a further page.
- **Tests:** the links match the list, the marked one, and the drawer closing on phones.
- **Done when:** each built section is one click away from anywhere in the app.

**Outcome, sidebar (2026-12-27):** ✅ built, on the user's draft: a "Journals" group with a folding notebook for each year (`Sidebar/JournalYear.tsx`), instead of only this year's. **The years are the ones with books** (asked by the user): any with a book finished in it (one only started counted too until 2026-12-28), plus this one, which `/journal` opens, and the next from 20 December, as with goals (`stats.service.getJournalYears`). The journal's addresses use the same years, not the dashboard's, so a year without books is "not found". The notebook being read is unfolded and its section marked. The narrow sidebar has a small notebook for each year, with its last two digits, which opens its contents (asked by the user).

**Outcome, phone tab (2026-12-27):** ✅ built. The tab is marked on every page of any year's notebook. All five fit at 320px.

### 11a5 — Trying the page turn

- **Build:** a trial, not kept: the same page turning around the spine with Motion and with plain CSS 3D.
- **By hand too:** in both, the page can be dragged by its bottom corner and let go halfway (11a9), since that may be what decides.
- **Compare:** smoothness on the user's phone with a full page on it, how it looks in the middle of the turn, what it adds to the download, and stopping halfway.
- **Motion** is added only for the trial, in the latest version at least two weeks old (15.0.2 on 2026-12-27), and removed if it isn't chosen.
- **Done when:** the user has tried both and picked one. The plan records the choice and why.

**Outcome (2026-12-27):** ✅ done. The user found both stiff, so a third was added, a page that bends, and chosen at a softness of 50%. It bends like paper, needs no library (about 3 KB, against Motion's 47 KB) and stays at 60 frames a second in Chrome with the processor slowed 6 times. The trial page and Motion are removed.

### 11a6 — The page turn

- **Build:** the chosen turn between pages and spreads, forward and back. A far link is one turn, not one per page.
- **How:** the notebook stays mounted in the journal's layout and keeps the old page while the new one comes in, so nothing flashes. A second move during a turn finishes the first at once.
- **Loaded only in the journal.** The turn is skipped with reduced motion (`lib/prefers-still.ts`).
- **Accessibility:** what's turning can't be focused or read twice. After it, the focus goes to the new page's heading, which announces it.
- **Tests:** direction, a move during a turn, reduced motion, and where the focus lands.
- **Done when:** turning is smooth on the user's phone, and works the same with reduced motion on.

**Outcome (2026-12-27):** ✅ built, together with 11a9. `[year]/layout.tsx` keeps the notebook open (`contexts/NotebookContext.tsx`), and each address hands it its pages with those of the spreads beside it (`nearbyPages`), so a link turns the page before the server answers. `hooks/use-page-turn.ts` decides what turns, `Leaf.tsx` draws it, and `lib/page-bend.ts` has the maths: 16 strips, the outer edge first. The cover is hard, so it doesn't bend. A turn takes about 0.9 seconds, less on a phone. On phones the notebook is bound on the left, with the page before peeking out. Every page is as tall as the contents, so turning never changes the height (asked by the user).

⏳ **To check by the user:** on their own phone.

### 11a7 — Arrow keys and swiping

- **Build:** left and right arrows, and a sideways swipe, turn the page.
- **Never by accident:** arrows do nothing while a field, menu, tab list, slider or dialog has the focus. A swipe is ignored when it's mostly vertical or starts on something that scrolls sideways.
- **Where:** `src/hooks/use-page-gestures.ts`.
- **Tests:** each of those exceptions, the first and last page, and short swipes.
- **Done when:** a phone can go through the notebook with a thumb, and typing in a field never turns a page.

**Outcome (2026-12-27):** ✅ built. The page follows the finger from anywhere on it, as by its corner (chosen by the user), and `lib/page-gestures.ts` says what keeps the arrows and swipes for itself. Only touches swipe: a mouse still selects text. A swipe is left alone while the page is zoomed in, when sideways moves around it, and an arrow while it's held down or with another key. With reduced motion the page changes after the swipe.

### 11a9 — Turning a page by its corner

Asked by the user on 2026-12-27. Built with 11a6.

- **Build:** the bottom outer corners of the pages turn them: a click turns the page, and dragging the corner inward lifts it and follows the pointer or finger.
- **Letting go** past the middle finishes the turn; before it, the page falls back. A quick flick turns it too. Escape, or leaving the window, puts it back.
- **Seen as something to grab:** the corner curls a little on hover and focus, and is slightly folded on phones, where there's no hover. At least 44px to touch.
- **On one page** (phones), the right corner goes on and the left one goes back. The cover has only its right corner, and the last page only its left one.
- **Never in the way:** it's over the paper's margin, so it covers no text or control, and a drag that starts on the page itself still selects text or scrolls.
- **Accessibility:** the links under the notebook do the same, so the corners are hidden from screen readers and skipped by Tab. With reduced motion a click changes the page at once, and there's no drag.
- **Tests:** a click, a drag let go before and after the middle, a flick, Escape, the first and last pages, a second finger, and reduced motion.
- **Done when:** a page can be lifted, looked under and put back, with a mouse and on the user's phone.

**Outcome (2026-12-27):** ✅ built. Different from the plan, as the user asked while trying it: 15% of a page is enough to turn it rather than half, and pulling it back a little puts it back. The fold shows only on hover with a mouse and always on touch screens; the cover has none, nor does a phone's left corner, which can still be pulled.

### 11a8 — Past years

- **Build:** other years' notebooks open from the sidebar, which has every year and section already (11a4). No other way to switch (chosen by the user, 2026-12-27).
- **Every page says its year,** so a past notebook isn't taken for this one.
- **Tests:** the years on offer, the section kept, a new reader with only this year, and 1 January.
- **Done when:** last year's notebook opens, and the browser accessibility tests cover the notebook.

**Outcome, cover (2026-12-27):** ✅ built early, as asked by the user. Each notebook's address, `/journal/<year>`, is its cover, which stands alone at any width; the contents moved to `/journal/<year>/contents`, and spreads start there. The cover is a blue notebook with a gold elastic band, the year large at the top, then a message and "Reading journal" (chosen by the user from three, for every screen). It keeps a notebook's 3:4 shape and grows for a long message. A pencil on it edits the message (up to 80 characters), shown as it's typed; blank goes back to "My year in books". It's in the new `Notebook` table (`server/notebook/`, one row per reader and year), and `/privacy` says so. **Supabase needs the migration `20261227150000_add_notebook` before the next deploy.** The reader's own image waits for uploads (11.2p, chosen by the user).

**Outcome, past years (2026-12-27):** ✅ built. The year is handwritten in the top outer corner of every page (`PageYear.tsx`, chosen by the user) and turns with it. `e2e/journal.spec.ts` opens and closes this year's notebook and last year's, for which the test library has a read, and checks a new reader has only this year; the keyboard and 320px checks include the journal.

⏳ **To run by the user:** `npm run test:a11y`, which builds the app.

## 11b — Recording what happens to the TBR

Every week without this is history the TBR tracker (11c) can never show, so it comes early. Question 7 first. Nothing to see yet. **11b1 to 11b3 are deployed together,** or some moves would be missed.

A TBR book always has a format, since without one it's on the Wishlist. So a row only needs a book's formats before and after a change, and no formats means "not on the TBR".

### 11b1 — The table and its rules

- **Build:** `TbrEvent`: `userId`, `userBookId` (emptied, not deleted, when the book goes), `date` (the reader's calendar day), `formatsBefore`, `formatsAfter`, `reason` (added, started, finished, stopped, to the wishlist, back, formats, removed, counted), `createdAt`. Indexed by reader and date.
- **Rules:** `server/tbr/tbr.rules.ts`: whether a change needs a row, and what each row adds and takes away for all books and for each format.
- **Tests:** every pair of statuses, a format added or removed, and a change that doesn't touch the TBR, which gives no row.
- **Done when:** the rules cover each status change in `status.rules.ts`, and nothing in the app has changed.

**Outcome (2026-12-27):** ✅ built. A book leaves the TBR when it's started (question 7, chosen by the user), as on the shelf. `tbrChange` gives the row a change needs, or null, and `tbrEffect` what a row adds or takes away in all and in each format. A wishlist book that gets a format is "added", not "back". Migration `20261227160000_add_tbr_events`, applied locally. **Supabase needs it before 11b1 to 11b3 are deployed.**

### 11b2 — Recording single changes

- **Build:** a row in the same transaction for `addBookToLibrary`, `updateStatus`, `moveUserBook`, `editUserBook`, `updateFormats` and `removeUserBook`, through one function in `server/tbr/`.
- **The day** is the reader's own: from their stored timezone, or UTC without one.
- **Also from the journal:** logging a book as read can start it (`journal.service`), which leaves the TBR.
- **Tests:** a row for each of these; none when the change fails or is undone; a format added to a TBR book.
- **Done when:** changing one book in any way leaves the rows equal to the shelf.

**Outcome (2026-12-27):** ✅ built. `tbr.service.recordTbrChanges` takes any number of books, so 11b3 can use it as it is. The day is the one the change was made on, also when a book is logged as started on an earlier day, so a month's total is always what the shelf had then. Each change now holds its book first (`library.model.lockUserBook`), so a double tap can't record it twice. Imports add books through `addBookToLibrary`, so they're recorded too, one at a time. Checked on a temporary database with hundreds of random changes, some at the same moment: the rows added up to the shelf after each.

### 11b3 — Recording the rest, and the first count

- **Build:** the same for `updateStatuses`, `removeUserBooks`, both imports, and a document replaced by a found book. Written many at a time, so an import of 200 stays fast.
- **The first count:** a one-time script, safe to run twice, that writes a "counted" row for each book now on the TBR. Run locally, then by the user on Supabase right after the deploy.
- **Then** `/privacy` says this history is kept.
- **Tests:** a bulk move over several statuses, an import that only adds formats, running the count twice, and a check that adds up all rows and compares them with the shelf, for each format.
- **Done when:** that check passes on the local copy of the user's library after moves of every kind.

**Outcome (2026-12-27):** ✅ built. Bulk moves and deletes write their rows in one go, and a document replaced by a book the reader already has leaves the TBR as "removed".

- **Deviation:** imports still write one row at a time, since each book has its own transaction and its row must be in it. An import of 200 took 0.6 s on the local database; not measured on Supabase.
- **The first count** is `prisma/count-tbr.ts`, a preview without `--apply`. It also counts books that left or changed between the deploy and the count, which the rows show were there before, and dates the count no later than the first of them. It ends by comparing the rows with the shelf, in all and by format.
- **Checked** on a temporary copy of the local library: changes of every kind before and after the count, some at the same moment, and the count run twice. Then counted on the local database.
- **`prisma/merge-duplicate-docs.ts` doesn't record what it merges:** if it's ever run again after the count, the rows will no longer add up to the shelf.

**The user must, in this order:** apply the pending migrations on Supabase, deploy, then straight away run `npx tsx prisma/count-tbr.ts` on Supabase, check the preview, and run it again with `--apply`.

## 11c — TBR tracker

How the TBR grows and shrinks, month by month. Needs 11b. Question 8 first.

### 11c1 — The table

- **Build:** a row per month: the number at the start, added, removed, and the new total, which is the next month's start. The year's own totals are under it.
- **Data:** `server/tbr/` adds up 11b's rows. Months to come are left out, and the current one says "so far".
- **"Counted" rows** are the starting number, never "added".
- **Tests:** a book added and started in the same month, one that comes back, a removed one, and a month with nothing.
- **Done when:** the last total is the number on the TBR shelf.

**Outcome (2026-12-27):** ✅ built, drawn like a photo of the user's own page: a row of inked boxes for every month with an amber edge, and the names highlighted from below. The title is handwritten like every other, highlighted like the months (`isHighlighted`, the `highlighter` utility); the photo's typed label was a fix to the paper journal, not part of the design. Its strip of tape was drawn too, then taken off and kept for the themes (14f2), as asked by the user.

- **When a book is added (question 8, answered by the user):** the month they got it, or the one it was added to Inkwell when that isn't known. A year alone isn't a month, so it counts as not known. The date is also passed over when it would have the book on the TBR twice, or gone before it came.
- **Changed by the photo:** all twelve months are there, with empty boxes for those to come or before the recording. The year's totals were a sentence under the boxes, which the user then took off (2026-12-27), with 11c2's note on books in two formats.
- **Got before the recording began:** part of the first month's initial number, until 11c3, which spreads them by the date acquired and counts a book read since as removed (asked again by the user on 2026-12-27).
- **A deleted book** loses the date the reader got it, so its addition moves to the month it was added to Inkwell.
- **On phones** every page of the notebook, cover included, is at least 31.5rem tall, so turning to this one doesn't change the height.
- **Checked:** the last total is the shelf's for every reader in the local database, and the page was looked at in Chrome at 320, 390 and 1280 with a stand-in for the app around it. ⏳ `npm run test:a11y` has a new test for this page, still to be run.

### 11c2 — By format

- **Build:** a filter over the table: all, ebook, physical, audiobook.
- **Counting:** a book in two formats is in each, and once in "all", so the formats can add up to more, which the page says. A format added to a TBR book is an addition for that format only.
- **Not in the address:** a reload starts on "all", as the shelves do.
- **Tests:** a book in two formats, a format added then removed, and each filter against its shelf.
- **Done when:** each filter's last total is the TBR shelf's with the same filter.

**Outcome (2026-12-27):** ✅ built as a page for each format instead of a filter, chosen by the user and like their paper journal: Ebook, Physical and Audiobook TBR come after the page with all books, at `/tbr/2` to `/tbr/4`. The four totals are the shelf's for every reader in the local database.

- **A format added later** counts from the month the book came, not the one it was added in (changed 2027-01-01, asked by the user: a month's first number has every book they had by then in that format). So another format really got later counts from then too, as only the book has a date. One taken away and put back counts when it's back.
- **A section's fixed pages** have their titles in `more` (`lib/journal-pages.ts`). The contents and the sidebar link only to a section's first page.
- **Which sections face each other has changed,** and will again as sections get more pages: Book of the month no longer faces the Book matrix. 11f needs the key and the mosaic to face each other, so it has to see to that itself.
- **On phones** the notebook's pages are at least 33rem tall now.

### 11c3 — Months before the recording

- **Build:** earlier months, worked out backwards from the first count using acquired dates (or the date chosen in question 8) and read starts.
- **Marked as estimates,** with why: deleted books and moves weren't recorded. A book with no known date is in the earliest total, not in a month.
- **Tests:** the join with the first recorded month, finished books that were never on the TBR, and unknown dates.
- **Done when:** a past year shows a full table with every estimated month marked, and the totals meet the first count with no jump.

**Outcome (2026-12-27):** ✅ built (`tbr.rules.tbrHistory`). Books are added in the month the reader got them, back to the first one, and one read since left in the month it was started. Every total still ends on the shelf's for every reader in the local database.

- **Marked in lighter ink,** chosen by the user, with no text on the page; screen readers hear "(estimated)" after the month. The month of the first count is an estimate too, since what happened before it that month wasn't recorded.
- **No known date for getting a book:** the month it was added to Inkwell (question 8's answer), not the earliest total. Only a counted book deleted since is there from the start.
- **When a book left:** its first read with a known month, by its start, or its end when the start isn't known.
- **Left out, as never on the TBR:** books read before or on the day they were got, those with no known month for any read, and those with no format now.
- **Added already read, after the recording began:** counted by the same dates, so a recorded month can still change when such a book is added.

## 11d — Series tracker

The series a reader chose to track that year, drawn like the user's paper page (2026-12-27): the series' name on the left and a row of joined squares on the right, one for each of its books, painted once read.

**Decided by the user (2026-12-27),** in place of the first plan, which stored a series on every book, looked it up on Open Library and maybe asked the AI (question 9). None of that is built, and the Librarian keeps guessing series from titles.

- **The reader picks** which series to track in each year, and which of their books belong to each. The name is free text: "Sarah J. Maas" is an author.
- **How many books:** the reader writes it, so a series can have squares for books that aren't in Inkwell.
- **A square's line:** in ink for a book the reader has, and lighter, as if in pencil, for one they don't: on the wishlist, or not in Inkwell.
- **Painted** once the book is finished, in full colour when that was in the notebook's year and lighter when it was before. A book finished later than that year isn't painted in it.
- **A new year** starts empty, and offers last year's unfinished series.

### 11d1 — Series on the page

- **Build:** the page with its rows, and adding a series on it by name and number of books, changing both, and removing it. Its squares are all in pencil until 11d2.
- **Data:** `TrackedSeries` (reader, year, name, number of books, place in the list), with row-level security, in a new module `src/server/series/`.
- **Many squares** go on to a second line, and many series on to further pages. The number of books has a limit.
- **Removing** a series asks first, and never touches the books.
- **Tests:** the limits, two series with the same name in a year, another reader's series, and a page with none.
- **Done when:** the three series on the user's paper page can be written in the notebook and look like it.

**Outcome (2026-12-27):** ✅ built (`src/server/series/`, `components/pages/journal/series/`). A series' name opens its dialog, to change or remove it, and "Add a series" is at the end of the last page.

- **Ten squares on a line,** as many as the paper page's longest row. They're on the right, a last line that isn't full too (asked by the user). On a phone they're under the name.
- **Limits:** 60 books in a series, 60 characters in a name and 100 series in a year. A name already on the year's list is refused, however it's written.
- **Pages:** six short series fill one, fewer when they have many books (`series.rules.seriesPages`). Every page of the journal now reads the year's series, since they decide how many pages come after them.
- **The order** is the one they were added in. `position` is stored, but nothing changes it yet.
- **Checked** in Chrome at 320, 390 and 1280 with a stand-in for the app around it. ⏳ `npm run test:a11y` has a new test for this page, still to be run.
- **For the user:** Supabase needs the migration `20261228120000_add_tracked_series` before the next deploy. It's applied to the local database.

### 11d2 — Choosing its books

- **Build:** a dialog from a series' row that searches the reader's library, wished for, owned or read, and takes several books at once. They fill the empty squares in the order they were chosen, and can be moved to another square or taken out.
- **Data:** `TrackedSeriesBook` (series, `UserBook`, square), one book per square and once per series. Deleting a book from the library empties its square.
- **Ink, pencil and paint** come from the book as it is now, never stored. A finished book is in ink even with no format.
- **More books than squares** adds squares. The number can't be made smaller than the last square in use without saying which books leave.
- **Each square** says its book and whether it's read, on hover, on tap and to screen readers, never by colour alone. It opens the book's page.
- **Tests:** a book read twice in two years, one finished with no date, a wishlist book that's then bought, two series with the same book, and another reader's book.
- **Done when:** finishing a book on the shelf paints its square.

**Outcome (2026-12-27):** ✅ built (`SeriesBooksDialog.tsx`, `BookSquare.tsx`, `series.rules.seriesBookLook`). An empty square opens the dialog. A chosen one says its book on hover or a tap, with links to open the book or change the books.

- **Finished with no date** is painted in the lighter colour, since it can't be told to be this year's.
- **In ink** is every book but a wishlist one, so a borrowed book being read is too.
- **Moving a book** to a square in use swaps the two. A smaller number of books is refused while a book is in a square that would go, saying which.
- **A document replaced by its public book** (8.3b) hands its squares over to it.
- **Highlighted** like the TBR tracker: the title and the series' names (asked by the user).
- **A second page** has the first's title, with its number beside the year ("2026 · 2"), chosen by the user from four. It's the same for any section that goes on to more pages; the TBR's keep their own names.
- **Each screen fills its pages** (chosen by the user): 11 short series on a page of a notebook with two side by side, and 7 on one page, fewer with long names or more squares (`series.rules.seriesPages`). So a series can be on another page on the phone. The space between them grows with the notebook (`series-gap` in `globals.css`). The server knows the width from the `notebookWidth` cookie, which the browser sets when it differs (`use-notebook-width.ts`); before that, phones are taken to have one page (`notebook.request.isNotebookWide`). A page only the smaller screen has leads to the last one.
- **For the keyboard,** only the first empty square of a series is a stop, since they all open the same dialog.
- **Checked** with the real queries on a temporary copy of the local database, since dropped, and drawn in Chrome at 320, 390 and 1280. ⏳ `npm run test:a11y` covers choosing a book too, still to be run.
- **For the user:** Supabase also needs the migration `20261228130000_add_tracked_series_books` before the next deploy. It's applied to the local database.

### 11d3 — From one year to the next

- **Build:** when the year before has unfinished series, a button on an empty page brings them over with their books. Series already on the page are left alone.
- **Unfinished** means at least one square isn't painted by the end of the year before.
- **The two years are separate** afterwards: changing one never changes the other.
- **Tests:** a finished series left behind, pressing it twice, and a year with nothing before it.
- **Done when:** 2027's page can take 2026's unfinished series, and the books read in 2026 are in the lighter colour.

**Outcome (2026-12-27):** ✅ built (`BringSeries.tsx`, `series.service.bringUnfinished`, `series.rules.isUnfinished`). An empty tracker has "Bring 4 unfinished from 2026" above "Add a series".

- **All of them come at once,** at the end of the list, and any can be removed. An empty square counts as a book not read.
- **Pressing it twice** brings nothing more: the second press waits for the first, and a series with the same name is left alone.
- **Only the year just before** is looked at, and only while the tracker is empty: once a series is added by hand, the button is gone.
- **Checked** with the real queries on a temporary copy of the local database, since dropped, three presses at once included. ⏳ `npm run test:a11y` covers it too, still to be run.

## 11e — Reading tracker

How much was read each day (moved from Phase 9b2 by the user, 2026-12-26: only in the journal).

### 11e1 — The year's grid

Designed by the user on 2026-12-27 from a photo of their paper tracker, replacing the plan's bars of the latest days.

- **Build:** a column for each month and a square for each day, with days that don't exist blacked out. The more was read, the darker the square, in ten steps of one palette color (blue, chosen by the user), with a key beside the grid. The paper one's note under the key isn't needed.
- **Several books on a day** are added up (chosen by the user), as in the daily goal; over 100% is the darkest. A day read with no progress tracked has the lightest shade (chosen by the user).
- **Hovering or tapping a square** says how much of each book was read.

**Outcome (2026-12-27):** ✅ built (`journal/tracker.rules.ts`, `journal.service.getTrackerDays`, `reading/ReadingTracker.tsx`, `lib/tracker-days.ts`, the `read-1` to `read-10` colors in `globals.css`).

- **The keyboard** has one stop, on the latest day read, and the arrows move between the days read, so they don't turn the page there.
- **A book's first update** counts everything up to it as read that day, as on the dashboard. The square doesn't say so, unlike in the first plan.
- **The squares** are 14 pixels on a phone, so that the whole year fits on the page; they grow with the notebook.
- **Checked** against the dashboard's calendar and daily goal for every local reader, and drawn in Chrome at seven sizes. `npm run test:a11y` covers the page too and passed, after two fixes it led to: toasts have a name, and with reduced motion the focus goes to the new page's title.

### 11e2 — The daily goal

The whole year is on 11e1's page, so there's no moving by month. What's left is the goal.

- **Build:** mark the days that reach that year's daily goal, when there's one, and say so in words too. How it looks is asked when it starts.
- **Tests:** no goal, a goal no day reaches, and a day right on it.
- **Done when:** the days marked are those the goal counts.

**Outcome (2026-12-28):** ✅ built (`tracker.rules.isGoalReached`, `tracker-days.goalText`, `GoalDot` in `reading/ReadingTracker.tsx`). A day that reached the goal has a small gold dot in its top right corner, chosen by the user from eleven drawings, and the key says "Goal reached".

- **In words:** an opened day says "Reached the daily goal of 20%" or "Below the daily goal of 20%", and a reached one's name for screen readers ends in "Goal reached".
- **Beside the grid** (asked by the user): the daily goal above the key, and how many days of the year reached it at the bottom.
- **Celebrations** (asked by the user), each time the page opens. The dots light up from the bottom row to the top one while the count goes up:
  - **183 days in all,** on any dates: all the dots, then confetti.
  - **Every day of the current month** (so only on its last day, chosen by the user): only that month's dots, then confetti. It comes before the 183 days.
  - **Every day of the year:** all the dots, then fireworks.
  - They're over in five seconds, block nothing, and don't play with reduced motion (`tracker.rules.goalMilestone`, `hooks/use-celebration.ts`, `lib/goal-celebration.ts`).
- **A page of the notebook knows when it's in view** (`contexts/PageStateContext.tsx`), so nothing plays while it's turning or when a pulled page is put back.
- **Nothing is said** in a year with no daily goal, or on a day read with no progress tracked.
- **Checked** in Chromium with the page alone, at phone and desktop widths, with made-up days. ⏳ `npm run test:a11y` still to be run.

### 11e3 — Notes on a day

❌ Dropped by the user on 2026-12-28, before it started: no note, mood or minutes for a day. The reading tracker is finished with 11e2.

## 11f — Reading mosaic

Called "Goal mosaic" until 2026-12-28, when the user renamed it.

Defined by the user on 2026-12-27, with photos of their paper one: a square for each book finished in the year, cut into four triangles by its diagonals, each colored by a detail. The key and the mosaic face each other. Nothing is stored. It has nothing to do with the reading goals, and the colors don't have to be those of the photo (both the user, 2026-12-28; questions 14 and 15).

### 11f1 — The rules

✅ Built on 2026-12-28.

- **Build:** `server/stats/mosaic.rules.ts`: the band of each detail, clockwise from the left.
  - **1, left, month** it was finished: 12.
  - **2, top, days** it took: 1 to 11, and 12 or more. The first and last day both count, as on the book's page.
  - **3, right, pages:** up to 100, 101–150, 151–200, 201–250, 251–300, 301–350, 351–400, 401–450, and more than 450.
  - **4, bottom, genre:** the one its card shows. The genres with a color are picked from the books the reader owns, and any other is "Other" (question 14).
- **Unknown:** no page count, no start date or only a year gives no band, never a guess.
- **Tests:** each band's edges (100 and 101, 450 and 451, 11 and 12 days), one-day reads, and each unknown.
- **Done when:** any read gives its four bands.
- **Outcome:** `stats/mosaic.rules.ts`: `mosaicBands` and `mosaicGenres`, the 9 genres most of the owned books have. Nine is Claude's choice, as many as the user's paper key, so the colors can be told apart. `read-label.rules.daysToRead` is now shared with the book's page. Nothing shows it yet.

### 11f2 — The key

✅ Built on 2026-12-28.

- **Build:** the key page: the numbered square showing which triangle is which, then the four lists with their colors.
- **Colors** don't have to be the user's own from the photo (the user, 2026-12-28), and must be told apart on the paper. Colors repeat between details, as on paper, since the triangle says which one it is.
- **Tests:** neighbors in each list are different enough, and each list has all its bands.
- **Done when:** the user agrees with the colors.
- **Outcome:** `mosaic/MosaicKey.tsx`, `lib/mosaic-key.ts`, `stats.service.getMosaicGenres`, and the `--mosaic-*` colors in `globals.css`. The user chose the pastel set from six drawings (2026-12-28). The first shades were darkened slightly so none looks like the paper, which is what an unknown detail looks like.
- **The numbered square** floats beside the title, at the top left, taking no room and with no text beside it, and each triangle says "Month", "Days", "Pages" or "Genre" on hover, focus or a tap (all the user, 2026-12-28).

### 11f3 — The mosaic

✅ Built on 2026-12-28.

- **Build:** a whole page of squares, in rows of 8, facing the key, whatever the goal. Each finished read fills the next one, in the order they were finished.
- **When the page is full,** a second one is added, but only once there's a read for its first square, and so on (question 15).
- **Drawn as SVG,** so it stays sharp, with a thin outline on every triangle so an unknown one is seen to be empty. (Unknown ones are grey since F13.)
- **Tests:** none, some, exactly a full page and one more; rereads; and a full page at 320px.
- **Done when:** the filled squares are the year's finished count.
- **Outcome:** `mosaic/MosaicPage.tsx`, `stats.service.getMosaic` and `getFinishedCount`, `mosaic.rules.mosaicPageCount`. A page has 88 squares (8 by 11) at every width, so an address always has the same books. The section is in the deployed notebook from now on.
- **The contents stand alone** (asked by the user, 2026-12-28): on two pages, they're on the right with the inside of the cover on their left. Every spread after them moved by one page, so the TBR tracker faces the Ebook TBR (`lib/journal-pages.openPage`).
- **The key and the squares face each other** when the series take 1 or 3 pages. With 2 or 4 they're split, chosen by the user over a blank page or a change of order.
- **A read known only by its year** has the year's first squares, since its date is kept as January 1, and no color for its month.
- **Checked** in Chromium with made-up books at seven widths, and the cover's turn. ⏳ `npm run test:a11y` still to be run, with a new test for both pages.

### 11f4 — Choosing a square

✅ Built on 2026-12-28, together with 11f3.

- **Build:** choosing a square shows its book and four details in words, with a link to the book's page (to its review, once 11.2g is built).
- **Keyboard:** the mosaic is one stop, with the arrow keys moving between squares. That's inside the grid, so the arrows don't turn the page there (11a7).
- **Screen readers:** each square is named by its book, and an empty one says "not read yet".
- **Tests:** the keys at the ends of rows, unknown details in words, and closing with Escape.
- **Done when:** the mosaic can be understood with no colors at all.
- **Outcome:** hovering a square (asked by the user), tapping it or pressing Enter on it opens the book's title, a link to its page, with the month, the days, the pages and the genre, each beside its color. They're the book's own values, not the key's bands ("512", and the genre behind "Other"). Hovering goes through the popup to the squares under it, and a click or a tap holds it so its link can be used. One popup serves every square, as in the reading tracker (`mosaic/MosaicPage.tsx`, `lib/mosaic-key.ts`).
- **⏳ Still to do:** `npm run test:a11y`, and the link to the review once 11.2g is built.

### 11f5 — The mosaic's animation

✅ Built on 2026-12-28, asked by the user.

- **Only for a reached goal or a full page** (asked by the user), each time the page opens: its colored squares pop up one after another, from left to right and line by line, in 1.7 seconds or less. One book short of the goal, or past it, the page is still.
- **Confetti and a banner after them** ("Goal reached: 30 books") while the books finished are exactly as many as the year's goal. The next book ends both. The banner comes up over the mosaic, then stays under it. With no yearly goal there's none.
- **The book that reached the goal** keeps stronger colors and a soft shadow from then on (subtle, as asked by the user), and its details say so. If the goal changes, the mark moves to the book that reaches the new one.
- **Fireworks instead** when the page is full (88 books), whatever the goal. The mosaic fades while they go off, or they're lost over its colors. With more books than that, each page has its own ending.
- **Outcome:** `mosaic.rules.mosaicFinale` and `goalPlace`, `lib/goal-celebration` `popDelay` and `popsSooner`; `Finale.tsx` is shared with the reading tracker, and so is `use-celebration.ts`. Under five seconds in all, and still with reduced motion.

## 11g — Reading challenges

Cards of squares, each filled by a finished read of the year. One way of storing them, so a new kind is mostly new rules. Built one kind at a time. Questions 11 and 12 first.

### 11g1 — Storing a challenge

✅ Built on 2026-12-28.

- **Build:** the tables and rules, with the alphabet as the first kind.
- **Data:** `Challenge` (reader, year, kind, title) and `ChallengeSquare` (its place, what it asks for, and the read that fills it, or empty). A square opens again when its read is deleted or leaves the year.
- **Rules:** `server/challenges/`: what each kind's squares are, which reads fit one, and how far along it is, which is never stored.
- **The alphabet:** the first letter of the title, skipping "The", "A" and "An" and any accents. A title starting with a number fits no letter.
- **Tests:** those titles, a read of another year refused, one that doesn't fit refused, and the rule from question 12.
- **Done when:** a challenge can be made and filled from tests.
- **Outcome:** `server/challenges/`: `challenge.rules.ts` (`titleLetter`, `newSquares`, `fillSquares`), `challenge.model.ts` and `challenge.service.ts` (`getChallenges`, `startChallenge`). Nothing shows it yet.
  - **Squares fill by themselves** (question 11): the first book finished in the year that fits goes in, and later ones don't replace it. This is worked out each time and never stored. `ChallengeSquare.readId` and `keptEmpty` are unused: no challenge has books the reader chooses (11g4).
  - **No title** on `Challenge`: a year has one of each kind, so the kind names it.
- **For the user:** Supabase needs the migration `20261228140000_add_challenges` before the next deploy. It's applied to the local database.

### 11g2 — The alphabet page

✅ Built on 2026-12-28.

- **Build:** starting the challenge, then 26 squares with the letter, or the cover of its book.
- **Filling:** letters fill by themselves (question 11), with the first book read that year. The reader can't change it (asked by the user on 2026-12-28).
- **Progress** is written below the letters: "14 of 26". Hard letters can stay empty with nothing lost.
- **Tests:** none, some and all filled, and a letter nothing fits.
- **Done when:** a year's reads fill their letters.
- **Outcome:** `components/pages/journal/challenges/`, `challenge.controller.ts` and `challenge.schema.ts`. Chosen by the user:
  - **Picking a challenge** is the section's first page, drawn like the contents (`PickChallenge.tsx`, the list in `lib/challenge-kinds.ts`). Each one started has its own page after it, `/challenges/2` on, with its name as the title; it opens on starting. A removed one's address goes back to the first page.
  - **Two looks,** with a switch on its page between them, "Covers" on its left and "Titles" on its right, gold when on the right (`Challenge.look`): the books' covers, which it starts with, with the title written on a book with no cover as in the reading calendar, or a list of titles. All 26 on one page.
  - **An empty letter** suggests up to 5 books of the TBR that start with it, at random, others each time it's opened, with their small covers, titles and authors (`suggestBooks`).
  - **All 26 filled:** the letters pop up one by one, then fireworks, each time the page opens.
  - **Removing it** asks first.
  - **A filled letter's popup** has its book's title, with the cover beside it when the page lists titles.
  - **Letters open on a click only,** never on hover (asked by the user). The mosaic's squares still do both (`SquarePopup.tsx`, `use-square-popup.ts`).
- **For the user:** Supabase also needs the migration `20261228150000_add_challenge_look` before the next deploy. It's applied to the local database.

### 11g3 — Tropes

✅ Built on 2026-12-28.

- **Build:** a card of 12 tropes of one genre, chosen by the reader when starting.
- **Fits:** a read whose shown genre and shown trope are the card's genre and that trope. Squares only fill by themselves.
- **Tests:** an edited trope, one the reader removed, a book of another genre, a genre with too few tropes, and which tropes a card gets.
- **Done when:** the challenge works with no new table.
- **Outcome:** `TropesChallenge.tsx` and `TropesCard.tsx` in `components/pages/journal/challenges/tropes/`, and `tropeGenres` and `cardTropes` in `challenge.rules.ts`. Chosen by the user on 2026-12-28:
  - **Starting** opens a menu of the genres with at least 12 tropes (8 of them today). Each says how many of the card's tropes a TBR book would fill, a small "8/12" that the menu's heading explains, and those with the most come first.
  - **Several a year,** one for each genre, each on its own page named after it ("Romance trope challenge"), in the order they were started, and numbered among themselves beside the year ("2026 · 1") and in the links between them ("Page 1"), like the series tracker's. "Trope challenge" stays on the first page while a genre is left.
  - **The 12 tropes** are the genre's most common in the reader's TBR, among its books of that genre, with chance deciding between equals. They stay for the year; removing the challenge and starting again picks others.
  - **The look** is photos taped to the page, with the book's cover, or "?" while empty. There's no switch.
  - **A photo's popup** is the alphabet's: its book with the cover, or up to 5 TBR books that fit. All 12 filled end in the same fireworks.
  - `Challenge.genre` is a new column, by name, and part of the unique key; it's empty, not null, for the other kinds, so a year still has one alphabet. Tropes are stored by name in `ChallengeSquare.asks`, so one later removed from the list stays on the card and nothing new fits it.
  - Shared with the alphabet: `SquareInfo.tsx` (was `LetterInfo.tsx`), `Suggestions.tsx` and `RemoveChallenge.tsx`.
- **For the user:** Supabase also needs the migrations `20261228220000_add_tropes_challenge` and `20261228230000_allow_trope_challenge_per_genre` before the next deploy. They're applied to the local database.

### 11g4 — Bingo: the card

✅ Built on 2026-12-28.

- **Build:** a 5 × 5 card with a free middle square, shuffled and seen before starting. Another each time the year's cards are full.
- **Tests:** 24 different prompts needed, one not on the list refused, too long refused, what fits each prompt, and which prompts a card gets.
- **Done when:** a card can be made and started on a phone.
- **Outcome:** `components/pages/journal/challenges/bingo/` (`StartBingo.tsx`, `BingoCard.tsx`, `BingoChallenge.tsx`), `bingo.rules.ts`, `challenge-book.rules.ts` and `pick.rules.ts` in `server/challenges/`. Chosen by the user on 2026-12-28:
  - **Prompts come from a ready list only** (98 of them, `PROMPTS`), and **squares fill by themselves**, so each prompt is one Inkwell can check: genre, tags, length category, format, title, number of authors and reading dates. None uses page counts or publication years, which most imported books don't have.
  - **Starting** opens a dialog with a card. "Shuffle" deals another; single squares can't be swapped. Under it, how many squares the reader's TBR can fill, each book in only one (`countFillable`). Nothing is stored until "Start", which sends the card seen, checked against the list.
  - **The hardest squares are filled first** (`fillSquares`, asked by the user): those the fewest books of the TBR fit, so a printed memoir goes in "A true story" before "A printed book". A book is on a card only once, even when read twice in the year, and moves to another square it fits when that lets one more be filled.
  - **18 easy and 6 hard:** the hard ones are drawn from the prompts no TBR book fits, or in a big TBR, from the 12 that the fewest fit.
  - **The look** is a printed white card with a navy "BINGO" header, slightly crooked, with a gold shape on filled squares, whose prompt still shows. Each card has one shape, dealt at random with its prompts: heart, star, flower, cat, sun or apple (`Challenge.shape`, `lib/bingo-shapes.ts`).
  - **Another bingo** can start once all of the year's are full (`canStartBingo`), checked on the server too. No prompt is on two of a year's cards, so there are at most four. A book is on only one of them, the first started filling first. Two or more are numbered, as the trope challenges are (`Challenge.number`, which is part of the unique key).
  - Prompts are stored by what they say in `ChallengeSquare.asks`, as the tropes are; the free square (place 13) isn't stored or counted.
- **Also asked by the user:** on the first page, trope challenges started are listed under "Trope challenge", which stays there, as "All started", with none left. So are the bingos under "Bingo challenge", always numbered; its line says "In progress" while one is still to fill. Each challenge's page has "All challenges" in its bottom left corner, back to that page. The link back from the bingo to the trope challenges only says "Trope challenges".
- **For the user:** Supabase also needs the migrations `20261229000000_add_bingo_challenge` and `20261229010000_add_bingo_shapes` before the next deploy. They're applied to the local database.

### 11g5 — Bingo: playing

✅ Built on 2026-12-28.

- **Build:** counting lines: rows, columns and diagonals. Squares already fill by themselves (11g4). Opening one says its book, or suggests some from the TBR, as in the other challenges.
- **Tests:** each kind of line, two at once, a full card, a line lost when a read is removed, and when each celebration plays.
- **Done when:** a line made by the last square is noticed at once.
- **Outcome:** `bingo-lines.rules.ts` (`madeLines`), `PlayedBingo.tsx` and `BingoLines.tsx`. Chosen by the user on 2026-12-28:
  - **A line** is a red pen line drawn across its squares, whose prompts still show through. The free square counts. Lines are also said in words for screen readers.
  - **Lines** draw themselves and end in confetti, each time the page opens, then fade away. Without animations, they stay.
  - **A full card** has no pen lines, since all twelve hide it. It's stamped again square by square, then fireworks, each time the page opens.
  - **A book that finishes a line or the card** while its page is open starts the celebration too, for only what it finished (`useBingoCelebration`).
  - A square's popup is the other challenges', and on a filled one, "Change book" (`ChangeBook.tsx`).
  - **Each square's book can be changed once** (bingo only), for any book finished that year that isn't on one of the year's bingos, those that seem to fit listed first and apart from the others, or for none: the square then stays empty until a new read fits. Kept in `ChallengeSquare.readId`, `keptEmpty` and `passedOver` (the reads that no longer fill it by themselves). If the chosen read is deleted or leaves the year, the square fills by itself again and can be changed again.
  - **An empty square** has two tabs: the TBR's suggestions, then the same finished books to put one in it (`AddFinishedBook`). That is its one change, so a square the reader emptied only has the suggestions.
- **For the user:** Supabase also needs the migration `20261229020000_add_square_passed_over` before the next deploy. It's applied to the local database.

## 11h — Book of the month, the matrix and the year

Two sections built as one step, since each needs the other: the matrix ranks the books of the month, and its winner is the book of the year. Questions 10 and 13 first.

**The books of the month and of the year:** the reader's favorite of each month, and then of the year.

**The matrix:** defined by the user on 2026-12-27, with photos of their paper one: up to 12 books, every one against every other, one pair at a time, to rank them. A staircase with a row per book: its own letter and color in the row's last square, its title after it, and in every other square the letter of the one the reader liked more. Under it, each letter's number of wins.

### 11h1 — Picking a month's book

✅ Built with 11h2 on 2026-12-28, as chosen by the user.

- **Build:** for each month, choosing one of the books finished in it. A month with one book still asks; one with none is skipped.
- **Data:** `MonthPick`: reader, year, month and read, one per month.
- **When things change:** if the read is deleted or no longer ends in that month, the pick is gone and the month asks again, rather than showing a wrong book.
- **Partial dates:** a read with only a year known can't be picked for a month.
- **Tests:** changing a pick, a book finished in another month refused, another reader's read refused, and a changed date.
- **Done when:** a pick is kept, and disappears when its read moves to another month.
- **Outcome:** `server/favorites/` (`month-pick.model.ts`, `favorites.rules.ts`, `.service.ts`, `.controller.ts`, `.schema.ts`), on top of the dashboard's books by month (`stats.service.getFinishedByMonth`), which leaves out reads with only a year known. A pick can be made as soon as the month has a finished book, and changed any time (the user's choice). A pick whose read moved to another month is ignored, not deleted, so it's back if the date is corrected. Rereads are neither offered nor accepted (asked by the user on 2026-12-28): a read is one when the book has an earlier finished read, or one with no date, as in the bingo (`library/read-order.rules.isReread`).
- **For the user:** Supabase needs the migration `20261230000000_add_month_picks` before the next deploy. It's applied to the local database.

### 11h2 — The twelve months

✅ Built on 2026-12-28.

- **Build:** the page with twelve places, each with its month and the picked cover. A month without a pick says "Choose", and months to come are empty.
- **On phones** three across, and four on wider pages.
- **Opens** the choice for that month, with a link to the picked book's page (to its review, once 11.2g is built).
- **Tests:** this year and a past one, months with no books, and cover fallbacks.
- **Done when:** the whole year is seen at once, and any month can be changed from it.
- **Outcome:** `components/pages/journal/favorites/` (`MonthFavorites.tsx`, `MonthChoice.tsx`). The look is a clothesline, chosen by the user from eight: covers pegged to three strings, four to a string on every screen. Clicking a month opens a popup with its book's link and the others finished in it, and clicking one picks it. Months with nothing finished, past or to come, are blank sheets.

### 11h3 — The rules

✅ Built on 2026-12-28.

- **Build:** `server/matrix/matrix.rules.ts`: the pairs of a set of books, the wins of each, and their places.
- **Counting:** a book's own square doesn't count. With all pairs chosen, the wins add up to the number of pairs (66 for 12 books).
- **Ties:** two books with the same wins are ordered by the pair between them. When that doesn't settle it (three in a circle), they share the place.
- **Tests:** the user's own example: 11 books and 55 pairs, with wins 5, 0, 2, 8, 9, 3, 1, 10, 4, 6 and 7 from A to K. Also ties, a circle, one book, and pairs not chosen yet.
- **Done when:** the example gives *HP*, *Astrid Parker Doesn't Fail* and *Silver Tears* as the first three.
- **Outcome:** `server/matrix/matrix.rules.ts` (`matrixPairs`, `matrixPlaces`) and `types/matrix.type.ts`. A book is known by its month, since there's only the year's matrix. A tie of more than two is settled by the wins among those in it, over and over, until nothing tells them apart. After a shared place, the next counts everyone before it (1, 1, 3). Nothing uses the rules until 11h4.

### 11h4 — The year's matrix

✅ Built on 2026-12-28.

- **Build:** the staircase for the year, a row per month from J to D with that month's book, its totals under it, and choosing a square to say which of its two books was liked more.
- **Data:** `Matrix` (reader, year, kind), `MatrixBook` (its place and read) and `MatrixPair` (the two books and the winner). Totals and places are worked out.
- **As the year goes:** a month with no pick has an empty row (in a past year, only if it has a finished book to pick from). When a month's book changes, only its pairs are cleared, and the reader is told before.
- **Chosen by the user on 2026-12-28:** short month names (Jan, Feb, Mar…) mark the books instead of letters, each with its own color (later shades of one, see the Outcome), and the wins are bars under the staircase, most wins first. The bars were later replaced (see the Outcome).
- **Letters repeat** in the user's paper one (J for January, June and July), which is why. Squares are always named in full for screen readers ("June or March: March").
- **On phones** the staircase fits by shrinking to 12 small columns, and the titles go in a list under it.
- **Tests:** choosing, changing, a changed month, a book from another year refused, and a table's structure.
- **Done when:** all pairs so far can be chosen, and the totals are 11h3's.
- **Outcome:** one page. A second one with the wins as bars was built and removed by the user the same day, once the matrix had its counts and ranking. `components/pages/journal/matrix/` (`MatrixPage.tsx`), `lib/matrix-squares.ts`, and `server/matrix/` with its model, service, schema and controller. The months are shades of the palette's blue, from light in January to dark in December (chosen by the user from five options on 2026-12-28).
- **Changed by the user on 2026-12-28:** true squares, with no heavy border around a month's own, whose name is bold instead. Titles stay on one line beside their month on phones too, so the squares are smaller there (about 23px at 390px wide, 18px at 320px). Clicking a month or its title shows its cover and whole title (`MonthBook.tsx`). The last row counts each month's wins. Under the matrix are the winner's cover and a small bar chart of every book's wins (`MatrixRanking.tsx`), with how many pairs are chosen under the cover, with up to three covers when the first place is shared.
- **Data, simpler than planned** since there's only one matrix: one table, `MatrixChoice`, a row per pair of reads. The matrix's books are the books of the month.
- **In a past year, only the months with a finished book to pick from** have a row and a column, whether or not one is picked (asked by the user on 2026-12-28). This year and the next have all twelve. The squares are the same size in both.
- **A changed month:** its choices are kept but don't count, so they're back if its old book is. The popup on Book of the month says so before.
- **For the user:** Supabase needs the migration `20261231000000_add_matrix_choices` before the next deploy. It's applied to the local database.

### 11h5 — Pair after pair

- **Build:** "Continue" shows two covers with "Which did you like more?", then the next pair not chosen yet, until none is left. The easy way on a phone.
- **With** how many are left, a way back to the last pair, and stopping at any time: each choice is saved at once.
- **The order** changes books often, so the same one isn't asked about five times in a row.
- **Tests:** the order, going back, stopping and continuing, a failed save, and the last pair.
- **Done when:** 66 pairs can be done with one thumb.
- **Chosen by the user on 2026-12-28:** in a dialog; the last pair closes it, and the page plays the ending; a pair can be skipped, and is asked about again after the others.
- **Outcome (2026-12-28):** ✅ built. Clicking a square opens `PairAfterPair.tsx` on its pair, then goes on to those left, with no button for it (asked by the user) (`hooks/use-pair-after-pair.ts`, the order in `lib/matrix-pairs.ts`). The next pair shows at once while the choice is saved; one that couldn't be saved is asked about again. A second tap within a quarter of a second is ignored. Once every pair is chosen, a square only changes its own. 11h4's small popup (`PairChoice.tsx`) is gone. Once the year has its winner (one book alone in first place, every pair chosen, and a book for every month or the year over), the page's squares pop up one by one and end in fireworks, with the winner's cover coming forward in a gold glow, each time it opens, as on a full challenge, and after the last pair. The dialog first ended in the winner with its own fireworks, removed by the user.

### 11h6 — The podium

❌ Dropped by the user on 2026-12-28: the ranking under the matrix (11h4) already shows the winner and the order.

- **Build:** the covers of the first three, first in the middle and highest, as in the user's photo.
- **"So far"** until every pair is chosen. A shared place shows both covers.
- **Read in order** (first, second, third) by screen readers, whatever their places on the page.
- **Tests:** unfinished, shared places, and fewer than three books.
- **Done when:** the podium follows the matrix as pairs are chosen.

### 11h7 — The book of the year

Decided by the user on 2026-12-28: the matrix's winner, with no bracket.

- **After 11h5,** since the year's matrix decides it (recommended in question 10). If the user wants a bracket too, it's planned here before it's built.
- **Build:** a large place for the winner on 11h2's page, with a link to the matrix. Until every pair is chosen it says how many are left.
- **Tests:** an unfinished matrix, a finished one, a shared first place, and a pick changed afterwards.
- **Done when:** finishing the matrix shows the winner here.
- **Chosen by the user on 2026-12-28:** the winner is marked where it hangs, instead of a large place that would shrink the twelve covers.
- **Outcome (2026-12-28):** ✅ built. The winner's cover has a gold ribbon (`favorites/Rosette.tsx`) and glow, and a line under the months (`favorites/YearBook.tsx`) says "Book of the year: …" with a link to the matrix. Until there's a winner, by the same rule as the matrix's fireworks (`hasWinner`), it says how many pairs are left, or only links to the matrix when none are.

### 11h8 — The A to L matrix

❌ Dropped on 2026-12-28. The user's A to L was the year's matrix itself, lettered so months with the same initial could be told apart. There's only one matrix.

- **Build:** another matrix for up to 12 books, as answered in question 13, lettered A to L, with a title of its own and the places from 1st to 12th under it.
- **Picking the books** from the reader's finished ones, as the Librarian does for its die. Adding one later adds only its pairs; removing one removes them, after asking.
- **Shares everything** with the year's: the rules, the staircase and pair after pair.
- **Tests:** 2 and 12 books, a 13th refused, adding and removing, deleting the matrix, and the same read twice refused.
- **Done when:** the user's paper example can be made in the app, with the same result.

## Fix — Series and challenges in past years

Asked by the user on 2026-12-28. ✅ built.

- **Series and challenges can only be started in this year or the next.**
- **A past year only has the sections it used** (extended to the others by the user the same day), and the others' addresses go to its contents (`notebook.service.describeJournals`, `notebook.rules.hiddenSections`):
  - TBR tracker: a book on the TBR at some time in the year.
  - Series tracker and challenges: one tracked or started.
  - Reading tracker: a day logged as read.
  - Book matrix: at least 2 books of the month.
  - The mosaic and the reading statistics always stay, since a past year only has a notebook with a finished book, and so does the book of the month, which can be picked at any time (asked by the user).
- **Those a past year has are only to look at:** nothing can be added, edited or removed (`requireOpenYear` in both services, and no buttons on the pages). Only the switch between covers and titles still works, and a read logged late for that year still fills its square.
- **The sidebar** gets each year with the sections it doesn't have (`notebook.service.listJournals`).

## 11i — Reading statistics

A chart by month, the year in numbers, a chart of what was added, the year's records (11i8), then "Then vs now" (asked by the user, 2026-12-26; put in this order by the user on 2026-12-28). Question 6 before 11i4. Charts use shadcn's `ui/chart.tsx` with 11a1's colors.

**The section's first page lists its pages** (asked by the user on 2026-12-28), as the challenges' does: `Contents.tsx` with `of`, each line dotted across to its page number. The bookcase moved to the second page, "Books by month". The others have "All statistics" in the bottom left corner, back to the list, the same button as the challenges' (`BackToList.tsx`).

**Then vs now compares** the number of books, total pages, formats and genres, chosen by the user, and nothing else but the books of the year (11i7) (authors were removed by the user on 2026-12-28). It's the notebook's year against the one before it, nothing is stored, and there's no migration.

### 11i1 — Books per month, by year

- **Build:** the twelve months on shelves, three on each. Each year is a book in its own color, thicker the more books were finished that month, with "5 books" on its spine. This year stops at the current month.
- **Which years:** five at most (asked by the user on 2026-12-28): the notebook's and the four before it with finished books, never later ones. All are shown at first.
- **Books with no month known** lie on a shelf of their own, over "Sometime in the year" (chosen by the user from three mocks), only when a year shown has some.
- **Colors** are from the app's palette (asked by the user), with dark writing on the light ones.
- **The legend** turns years on and off, and pointing at one (or reaching it with the keyboard) mutes the others' books.
- **Not only by color:** a month's books go from the latest year to the earliest, as in the legend, with a table for screen readers.
- **Tests:** years with no books, partial dates (a year alone is on the flat shelf), later years, and only five offered.
- **Done when:** a month's number is the one on the dashboard for that year.
- **Outcome (2026-12-28):** ✅ built, so "Reading statistics" is now in the notebook. It was a line chart at first, which the user didn't like. `stats.service.getFinishedYears` counts every year by month, `lib/year-spines.ts` decides which years are shown, their colors and the thickness (the same scale for every month, as much as the fullest fits, up to a limit in `Bookcase.tsx`), and `journal/statistics/` has the bookcase, its table and the legend. The notebook's year can't be turned off. No migration.

### 11i2 — The year in numbers

Asked by the user on 2026-12-28: a spread that counts the year, month by month.

- **Build:** one table on a page after the bookcase, with a row for each month and one for the year's total: books read, pages, rereads, ebooks, audiobooks and physical books. It was two tables, a page each, until the user asked for one page. The columns' names are written upwards on the smallest phones only and the months are shortened, with no lines between the columns (asked by the user).
- **The same numbers as the dashboard:** a reread counts again in the books and the pages, and a "+2" in pencil, in the top right corner of a month's pages cell, opens the list of its books with no page count, as on the dashboard (asked by the user, who then took the year's own off the heading).
- **A reread** is a finished read of a book already finished before, in any year. The first one isn't.
- **Partial dates:** the reads with only a year known have a line of their own, "Sometime in the year", before the total, only when there are some, as on the bookcase.
- **This year** leaves the months to come empty, not 0.
- **Formats** (user, 2026-12-28): the format read will be recorded on the review ([Phase 11.2](phase-11-2-reviews.md)), and a book read in more than one counts in each. Until a read has it, the formats the book is owned in count, as on the dashboard. They can add up to more than the books read; the note saying so was removed by the user.
- **Tests:** a reread in the same year and from an earlier one, a book in several formats and in none, no page count, a year alone, and the months to come.
- **Done when:** the totals are the dashboard's for that year.
- **Outcome (2026-12-28):** ✅ built. `stats.service.getYearNumbers` and `year-numbers.rules.ts` count the year, and `journal/statistics/NumbersTable.tsx` draws the table. `MissingPages` and `BookList` moved from the dashboard to `components/common/`. No migration. Phase 11.2 changes the formats to the ones read.

### 11i3 — Books added per year, by type

- **Decided by the user (2026-12-28)** ([Phase 9](phase-9-dashboard.md)'s questions 2–4): the year is when the reader got the book, or when it entered Inkwell if that isn't known; by format, a book in several counting in each and once in the total; only owned books.
- **Build:** a shelf per year (chosen from three mocks, over piles of books and stacked bars), five years at most: the notebook's own, with or without books, and the latest before it that have some. A spine per book in the color of its format, with the year and its total under the shelf (asked by the user). Pointing at a format in the key mutes the others, and pointing at its books on a shelf (or tapping them) says how many they are.
- **The year** is from `acquiredAt`, or `addedAt` when it isn't known. The two are never mixed in the data.
- **Tests:** a book in two formats, no acquired date, and a year with none.
- **Done when:** the totals add up to the books owned, when they're from five years or fewer.
- **Outcome (2026-12-28):** ✅ built. `stats.service.getBooksAdded` and `books-added.rules.ts` count the years, `lib/added-spines.ts` places the spines and `journal/statistics/BooksAdded.tsx` draws them, on a page after the year in numbers. With more than 50 spines on a shelf, each stands for 2, 5, 10 or more books, and the page says so. No migration.

### 11i4 — Then vs now: the rules

- **Build:** in `server/stats/`, the yearly functions take an end date, and pure rules give the differences.
- **The same part of both years:** on 10 March, last year counts up to 10 March, with its full total kept beside it. On 29 February, last year counts up to the 28th. A past notebook compares two whole years.
- **Partial dates (user, 2026-12-28):** a read with only a month known counts from the month's first day, and one with only a year counts only in the full total.
- **Differences in words:** "4 more than by this day last year", "the same", or "No data" when there's nothing to compare, never 0.
- **Tests:** each of these, and equal years.
- **Done when:** the rules give every sentence the page needs, with no page yet.
- **Outcome (2026-12-28):** ✅ built, with no page yet. `then-vs-now.rules.ts` splits the reads and compares books and pages, `stats.service.getThenVsNow` gives them for a year, and `lib/year-text.differenceText` writes the sentences. (Shortened in 11i5.) One query takes both years, instead of an end date on each yearly function. The next year's notebook, open in December, has nothing to compare yet. 11i6 uses the same split (`comparedReads`) for formats and genres.

### 11i5 — Then vs now: books and pages

- **Build:** the page, with the two years side by side for books finished and total pages.
- **Pages** as on the dashboard ([10.0c](phase-10-profile.md)), saying for each year how many books have no page count.
- **Tone:** fewer isn't shown as bad: no red, no arrows alone.
- **With nothing the year before,** the page says what it will compare next year.
- **Tests:** both years, one empty, and missing page counts.
- **Done when:** this year's numbers are the dashboard's.
- **Decided (user, 2026-12-28):** 11i5 and 11i6 are one page, "Then vs now": a pile of books for each year on top, with its books and pages beside it, and mirrored bars below for formats and genres, the year before to the left. Authors were built and then removed by the user, since they can change.
- **Outcome (2026-12-28):** ✅ built, `statistics/ThenVsNow.tsx`, the section's last page. The sentences are shorter than 11i4's to fit: "4 books more by this day · 42 in all of 2025". Past 25 books, each in a pile stands for several. Books with no page count are a pencil "+N" that opens their list, as in the year in numbers.

### 11i6 — Then vs now: formats and genres

- **Build:** the two other comparisons, on a second page if they don't fit.
- **Formats:** each with its count in both years; a book in two formats counts in each, and the page says so.
- **Genres:** the most read of either year, with "Other", using `genreBreakdown` and the genre each card shows.
- **Tests:** a genre in only one year, "Other" on both sides, and ties.
- **Done when:** the four comparisons the user chose are all there.
- **Outcome (2026-12-28):** ✅ built, `statistics/MirroredBars.tsx`. To fit a phone, it shows the 4 most read genres of both years together and "Other". One deviation: no note that a book in two formats counts in each, since the user removed it from the year in numbers. `stats.model.listComparedReads` reads both years.

### 11i7 — The books of the year

- **Asked by the user on 2026-12-28:** the favorite of this year and the year before, with its cover, title, author, genre and trope, on "Then vs now" itself, only when there is one. Chosen from three drawings: at the end of the page, the covers meeting in the middle.
- **A year's favorite is its matrix's winner,** by the same rule as the fireworks (`matrix.rules.hasWinner`): every pair chosen, and every month with a book or the year over (kept so by the user). So this year's shows only once it's final.
- **Outcome (2026-12-28):** ✅ built. `matrix.service.getYearFavorites` and `statistics/YearFavorites.tsx`. With a book to show, the rest of the page gets a little smaller so it all still fits; without one, the page is as before. A year without one says "Not decided yet" or "None chosen".
- **Changed by the user (2026-12-28):** the piles are shorter, 9rem at most instead of 14, to leave more room for the rest, which has more space between its sections and bigger covers. A cover with no picture has no title on it, since it's beside it.

### 11i8 — The year's records

Asked by the user on 2026-12-28: a page of the year's extremes, such as the fastest read, the longest read and the longest book. In the notebook it's after "Books added" and before "Then vs now", which stays last.

**The records** (the first three, and the average, are the user's; chosen by them on 2026-12-28):

| Record | What it is | Needs |
|---|---|---|
| Fastest read | the fewest days from start to finish | both days known |
| Longest read | the most days from start to finish | both days known |
| Longest book | the most pages | a page count |
| Longest wait | the most days between getting a book and first starting it | the day it was acquired, and the day started |
| Biggest day | the most pages read in one day, with the day and its most read book | logged progress, and page counts |
| Busiest month | the most books finished, with the month | the month finished |
| Most read author | the most finished books, 2 or more, as on the dashboard | nothing |
| Average day | pages a day, over the days read | logged progress, and page counts |

- **Not chosen:** shortest book, longest audiobook, longest gap, first and last book, and averages per book. The oldest book was left out since the year stored is the edition's, not when the book was first published ([Phase 11.2](phase-11-2-reviews.md) adds that one). The best streak is already on the reading calendar. The highest rated waits for the ratings of 11.2.
- **Which reads:** those finished in the year, rereads included. DNF books are in the graveyard (11j). The two about pages in a day count all the progress logged in the year, whatever became of the book.
- **Days** count the first and the last, as in the reading mosaic, so a book started and finished on the same day took 1 day.
- **Nothing is guessed:** a read missing what a record needs isn't in it, and a record nobody has is left out rather than shown empty. With one read, or all as long, there's no longest read. A reread has no wait.
- **Ties** go to the one finished first. The most read author's go by name, as on the dashboard.
- **This year** counts up to today, so its records can still change.
- **Choosing a book** opens its page.
- **Look (chosen by the user from drawings):** a sticky note for each, two by two, in yellow, blue and orange (`--note-1` to `-3`, for the themes, 14f), slightly tilted.
- **Tests:** partial dates, the same day, a reread, ties, one book only, no page counts, no progress logged, an acquired date after the start, and a year with nothing.
- **Done when:** every record shown can be checked against the books' own pages and the dashboard.
- **Outcome (2026-12-28):** ✅ built. `stats.service.getYearRecords` and `year-records.rules.ts` find the records, `lib/record-notes.ts` writes them and `statistics/RecordNotes.tsx` draws the notes. Pages in a day come from the exact percentages logged, not the rounded ones shown elsewhere (`progress.rules.readingDays` takes the rounding). A book first logged halfway counts all of it on that day, as in the reading tracker. No migration.

## 11j — DNF graveyard

Asked by the user on 2026-12-28: the books given up on in the year, each with its grave. In the notebook it's after Reading statistics and before Reading list (chosen by the user), and it's built in that order too.

**Decided by the user on 2026-12-28:** each grave has the title, the dates it was read, how far the reader got when that's known, and a short epitaph they can write. DNF books are only here, not in the reading list.

**Decided when it started (2026-12-28):**

- **Look:** everything on the stone, six big stones a page, chosen by the user from three drawings.
- **A DNF with no date** says "? – ?". It has no year, so it's at the end of this year's graveyard, and in the next year's once the year changes. So is one with only its start known, as "30 Sep 24 – ?".
- **A past year with none** doesn't have the graveyard, as with the series, challenges and matrix.

### 11j1 — The graves

- **Build:** the section and its pages, with a grave per DNF read of the year, over as many pages as it needs.
- **Data:** `ReadThrough` with the outcome DNF and its end in the year. How far they got is the read's last `ReadingSession` percentage, never stored.
- **Order:** by the day given up. A read with only a month goes at the end of that month, and one with only a year at the end.
- **A book picked up again** keeps its grave, since the DNF read is still there. A later read that was finished is only in the reading list.
- **Choosing a grave** opens the book's page.
- **Empty:** a year with none says so, kindly.
- **Tests:** another reader's reads, partial dates, no sessions, a book given up on twice, page breaks, and none.
- **Done when:** every DNF read that ended in the year has its grave.
- **Outcome (2026-12-28):** ✅ built, in `src/server/graveyard/` and `journal/graveyard/`. The whole stone was the link to the book's page until 11j2. The year is only written in a date when it isn't the notebook's. The stones' and grass's colors are tokens (`--stone-*`, `--grass-*`) for the themes (14f). No migration.

### 11j2 — The epitaph

**Decided when it started (2026-12-28):**

- **Limit:** 60 characters, not 120, so it's whole on the stone.
- **Writing it:** choosing a stone opens a dialog with the book's whole title, a link to its page and the epitaph. The stone no longer opens the book itself.
- **Years:** any year's epitaphs can be written and changed, unlike a past year's series and challenges.
- **Look:** titles take two lines at most, and the stones look like real stone.

- **Build:** writing, changing and removing the epitaph from its grave.
- **Data:** `Epitaph`: one per read (`readThroughId` unique), plain text on one line, up to 60 characters. Deleted with its read. The new table has row-level security.
- **Private:** never sent to the AI. `/privacy` lists it.
- **Tests:** the limit, text that looks like HTML, another reader's read and one that isn't DNF refused, removing it, and a failed save keeping what was typed.
- **Done when:** an epitaph written on a phone shows after a reload.
- **Outcome (2026-12-28):** ✅ built (`GraveDialog.tsx`, `epitaph.model.ts`, `graveyard.controller.ts`). Saving it blank removes it. The stone's speckles are the `stone` utility in `globals.css`, and its worn edges an SVG filter in `Graveyard.tsx`. The grass and earth they stand in are drawn by `lib/grass-blades.ts`. Migration `20261231010000_add_epitaphs`, applied locally; Supabase needs it before the next deploy. Still to check signed in: writing one on a phone.

## 11k — Reading list

The year's finished reads as a list, as in a paper journal. DNF books aren't in it: they have the graveyard (11j). Built before the reviews (asked by the user on 2026-12-28), which are [Phase 11.2](phase-11-2-reviews.md).

### 11k1 — The list

- **Build:** a line per read: title, author, and start and end dates, over as many pages as it needs.
- **Order:** by the day finished. A read with only a month goes at the end of that month, and one with only a year at the end of the list. A reread has its own line.
- **On phones** each line folds in two: title, then author and dates.
- **Data:** `stats.model.listFinishedReads` extended.
- **Choosing a line** opens the book's page, with the whole line as the target. Its review comes with 11.2h.
- **Rating (asked by the user on 2026-12-28):** each read shows stars. There are no ratings until 11.2b, so they're dummy stars until 11.2h puts the real ones in.
- **Tests:** the order with partial dates, rereads, and page breaks.
- **Done when:** its number of lines is the year's finished count on the dashboard.
- **Look (chosen by the user from drawings, 2026-12-28):** a library's borrowing card on each page, for eight reads, with its number and the year's total. The day finished is stamped in one of three inks from the palette (gold, blue and navy; asked by the user), with the start date under it.
- **Outcome (2026-12-28):** ✅ built, in `src/server/reading-list/` and `journal/reading-list/`, with its own query (`reading-list.model.ts`), since `stats.model.listFinishedReads` leaves out reads with only a year. The stars are made up from the read's id (`dummyRating`), as the user chose, and aren't read out by screen readers: **don't deploy them to other readers without knowing they're made up.** `sortByEnd` and `shortDate`, shared with the graveyard, moved to `server/library/`. The card's colors are tokens (`--card-*`, `--stamp-*`, `--star`). No migration.

## 11m — Themes

Moved to the mobile app's phase, as [14f](phase-14-mobile-app.md#14f--the-notebooks-themes) (asked by the user on 2026-12-28).

## 11n — Closing

### 11n1 — Browser tests

- **Build:** `e2e/journal.spec.ts`: every page with a library and for a new reader, on desktop and phone, with axe, the keyboard, and reduced motion.
- **Also:** 320px, 200% zoom, a past year, and the library given picks and a matrix in the test setup.
- **Done when:** `npm run test:a11y` passes with the journal in it.
- **Outcome (2026-12-28):** ✅ built. Each Playwright project has a reader of its own for the journal (`JOURNAL_USERS`), since its tests change the library; the setup gives last year three books of the month and one matrix choice. 200% zoom is tested as a 640 by 400 screen. Found and fixed: the mosaic key skipped a heading level, and the squares of the challenges and the matrix and the months of Book of the month had a label that didn't match what's drawn, so their names are now hidden text (`sr-only`) instead of `aria-label`.
  - **The red buttons** ("Remove", "Delete") had text at 3.36:1, across the app. The user chose to keep their pale red background with almost white text (`dark:text-foreground` in `ui/button.tsx`). On the notebook's paper they keep their dark red text.

### 11n2 — Speed and phones

- **Measure** with a few hundred finished books and a year full of sessions: how long each page takes to show, its queries, and what the journal adds to the download.
- **Fix** what is slow, or write down why it stays.
- **On the user's phone:** turning pages, the mosaic and the matrix.
- **Done when:** no page takes over a second on the local build, or the Outcome says which does and why.
- **Outcome (2026-12-28):** ✅ measured on the production build, with 1,500 books, 300 finished this year, 100 in each of three years before, 3,000 sessions and 24 books given up on.
  - **Showing a page:** 63 to 166 ms; with 20 ms added to each trip to the database, 336 to 785 ms; with that and a processor four times slower, 378 to 817 ms. The slowest are a past year's.
  - **Turning one:** 0.23 to 0.5 s, its motion included.
  - **Queries:** 41 to 107 for a page itself. Links fetched in advance brought a view to 207 to 427, without making a click any faster, so the sidebar's sections, the contents, the challenges started and the reading list's lines have `prefetch={false}`: now 67 to 161.
  - **Download:** 312 KB of scripts on a journal page, less than Settings (452 KB), and 12 to 50 KB for the page.
  - **On the user's phone:** not measured here; part of the user's own checks (11n3).

### 11n3 — The user's checks and closing

- **The user** goes through "Done when" signed in, on a laptop and a phone.
  - Done by the user on 2026-12-28.
- **Then** the plan, its README and `AGENTS.md` are updated, with the Supabase migrations to apply before the deploy, and the phase is closed.
- **Outcome (2026-12-28):** ✅ closed. "Done when" checked: the user's own checks, the browser tests (11n1), and on the user's local library the TBR tracker's totals match the shelf for each format. `/privacy` now also lists the challenges, books of the month and matrix choices.

**Before and after the next deploy, the user, in this order:**

1. **Back up** the Supabase database.
2. **Migrations:** `npx prisma migrate deploy` on Supabase. It runs only those missing, in order. New since the last merge to `main` (2026-12-19):
   - Phases 8 to 10: `20261226120000_add_user_book_hearted`, `20261226200000_add_reading_sessions`, `20261226210000_add_user_book_track_by`, `20261226220000_add_reading_goals`, `20261226230000_add_month_and_day_goals`, `20261227120000_add_user_profile`, `20261227130000_add_user_hidden_sections`
   - Phase 11: `20261227150000_add_notebook`, `20261227160000_add_tbr_events`, `20261228120000_add_tracked_series`, `20261228130000_add_tracked_series_books`, `20261228140000_add_challenges`, `20261228150000_add_challenge_look`, `20261228220000_add_tropes_challenge`, `20261228230000_allow_trope_challenge_per_genre`, `20261229000000_add_bingo_challenge`, `20261229010000_add_bingo_shapes`, `20261229020000_add_square_passed_over`, `20261230000000_add_month_picks`, `20261231000000_add_matrix_choices`, `20261231010000_add_epitaphs`
3. **Deploy.**
4. **Straight away, the first TBR count (11b3):** `npx tsx prisma/count-tbr.ts` on Supabase, check the preview, then again with `--apply`.

**Known when deploying:** the reading list's stars are made up until 11.2h, for every reader.

## From the first plan

- **Kept:** the review's rating as 1–10 (11.2b), percentage read per day, books added per year, then vs now, and challenges, in the steps above.
- **Already built since:** progress by format (9a1), goals per year, month and day (9b1, 9b8), the finish flow, and the book's page (9.0).
- **Kept by the user (2026-12-27):** a note, mood and minutes for each reading day was 11e3, dropped by the user on 2026-12-28. Still to be placed and written as steps, both outside the notebook:
  - Goals in pages or minutes, or between chosen dates. Proposed: after 11i, on the dashboard and in Settings with the other goals. defer
  - Dragging the TBR into the order to read it. Proposed: after 11c. It's on the shelves, not in the notebook. defer

## Done when

- Every section but the book reviews opens from the sidebar and by turning pages, in this year's notebook and in past ones.
- The TBR tracker's current total matches the TBR shelf, for each format.
- The notebook works by keyboard, with a screen reader, at 320px wide and with reduced motion.
- `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` and `npm run test:a11y` pass.

## Open questions

Asked when their step starts.

1. **From the first plan:** answered on 2026-12-27, below.
2. **The notebook (11a):** answered on 2026-12-27, below.
3. **The notebook (11a):** answered on 2026-12-27, below.
4. **Reading list (11k):** do DNF books get a line, marked as DNF? **Answered (2026-12-28): no, they're only in the DNF graveyard (11j).**
5. **Reviews:** in [Phase 11.2](phase-11-2-reviews.md#open-questions).
6. **Then vs now (11i):** last year up to the same day with its full total beside it (recommended), or always the whole year? **Answered (2026-12-28): up to the same day.**
7. **TBR tracker (11b, 11c):** does a book leave the TBR when it's started (recommended, as on the shelf) or when it's finished? **Answered (2026-12-27): when it's started.**
8. **TBR tracker (11c):** is a book "added" on the day it was acquired, or the day it was added to Inkwell? A Kindle import puts hundreds of books on one day by the second. Recommended: acquired when known. **Answered (2026-12-27): the day they got it, or the day it was added when that isn't known.**
9. **Series (11d):** ✅ answered on 2026-12-27: no series is stored on books or filled in by the AI. The reader picks the series to track each year and their books.
10. **Battle (11h):** is the book of the year the winner of the year's matrix (recommended: it settles 12 books fairly, where a bracket can't pair them evenly), or do you want a bracket as well?
11. **Challenges (11g):** does Inkwell suggest and the reader pick (recommended), or are squares filled by themselves? **Answered (2026-12-28): they fill by themselves. In the alphabet, the first book read is the one, and can't be changed. One challenge of each kind a year.**
12. **Challenges (11g):** can one book fill squares in several challenges (recommended), and more than one in the same challenge (recommended: no)? **Answered (2026-12-28): several challenges yes, more than one square in the same one no; a reread is another read.** Who writes the bingo prompts: a ready list, the reader, or both? **Answered (2026-12-28): a ready list only.**
13. **Book matrix (11h):** what is the second kind, A to L, for: any 12 books the reader picks (recommended), or something specific, such as a season? How many can a year have?
14. **Mosaic genres (11f):** the app has 28 genres and the key 9, and LGBT isn't one of the app's. A color for each of the reader's most read genres with one for "Other" (recommended), a color for all 28, or the reader picks which genres have one? And is LGBT added to the app's genres? **Answered (2026-12-28): the genres are picked from the owned books, the colors don't have to match the photo, and LGBT isn't added.**
15. **Mosaic size (11f):** past the goal, do extra squares appear (recommended)? With no yearly goal, does the page ask for one (recommended) or show only the finished books? **Answered (2026-12-28): the mosaic isn't related to goals. It's a whole page of squares, with a second page once its first square can be filled.**
16. **Themes:** moved with their steps to [Phase 14](phase-14-mobile-app.md#14f--the-notebooks-themes).
17. **Notes on a day (11e3):** dropped on 2026-12-28.

### Answered (2026-12-26)

- **Then vs now, what to compare:** the number of books, total pages, book formats, genres and authors. **Authors removed (2026-12-28).**

### Answered (2026-12-27)

- **Notebooks:** one per year.
- **Order of the sections (asked by the user on 2026-12-27):** as a reading year goes: TBR tracker, Series tracker, Reading tracker, Reading mosaic, Reading challenges, Book of the month, Book matrix, Reading statistics, DNF graveyard (added on 2026-12-28), Reading list, Book reviews. The steps are built in the same order (11c to 11k). Book reviews are last, as [Phase 11.2](phase-11-2-reviews.md) (changed by the user on 2026-12-28).
- **Font (question 2):** handwritten, titles and text alike (changed by the user on 2026-12-27; it was titles only). Text is 20px, since the font is small for its size.
- **Motion (question 2):** may be added for the trial in 11a5, and stays only if chosen.
- **Opening (question 3):** `/journal` opens on a cover with the year, then the contents. Links to a section skip the cover. The cover has a message the reader can change, and later an image of their own (11.2p).
- **From the first plan (question 1):** notes per day (dropped on 2026-12-28), other goals and ordering the TBR are kept, see "From the first plan".
- **Collages:** decorations first, own photos later.
- **Reading mosaic:** shown by the user in photos of their paper journal, and described in 11f.
- **Book matrix:** shown by the user in photos of their paper journal, and described in 11h.
