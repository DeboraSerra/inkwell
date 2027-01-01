# Phase 9 — Dashboard

[← Plan overview](README.md)

✅ Closed on 2026-12-26 ([9f](#9f--closing)). Asked by the user on 2026-11-21, to come before Phase 11. It replaces the "Welcome" placeholder at `/` (`src/app/(app)/page.tsx`). Phase 11's journal UI later adds the quick "log progress" and goal progress to this page rather than building a second dashboard.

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
  - **"I read today" first, then "Track progress"** (`TrackProgress.tsx`), for each book each day. The first click records the day (`journal.controller.markReadToday` → `journal.service.markReadToday`, a session at the percentage the reader was already on, once per book and day). Every book read on a day is kept, for the calendar. It also starts a read with no start date, on its first logged day, normally today (the user, 2026-12-26); the carousel stays on the book although it then sorts first.
  - **Carousel** (shadcn's `ui/carousel.tsx`, `embla-carousel-react` 8.6.0): one whole cover at a time with the edges of the ones either side, and the one in the middle is the one tracked. The last slide, "Add a book", opens a dialog of the TBR with a search (`TbrDialog.tsx`, asked by the user 2026-12-26): picking a book moves it to Reading with no start date, which the first "I read today" sets (the user's choice), and closes it. That slide is the only one with nothing being read. Tab stops at the active slide and the arrow keys change it. A book with no real cover (none, one that doesn't load, a single pixel, or one of Amazon's generic icons under `/images/G/`) shows the placeholder with its title on it, on the dashboard only (`BookCover`'s `title`).
  - Clicking a cover picks it and opens a menu: "Open reading list", "Open book details".
- **Edit streak log** (asked by the user, 2026-12-26; their video of Fable couldn't be opened, so it follows their description): the "…" beside the tracking button (`StreakMenu.tsx`) opens a calendar of the days read (`StreakLogDialog.tsx`); picking a day up to today opens its books (`LogBookDialog.tsx`, on the shared `BookDialog`). One list with checkboxes and a search: the books read that day first (whatever list they're on now), then Reading, then Finished, then TBR. Finished books were added at the user's request (2026-12-26): offered up to the day they were finished (`journal/finished-read.rules.ts`), they stay on Finished and keep their finish date; a day before the start moves the start back (both the user's choice). Nothing changes until Save, which saves everything in one transaction (up to 20 changes) and goes back to the calendar. `journal.controller` `loadLogBooks` / `saveLogDay` → `journal.service` `listLogBooks` / `saveLogDay` (`markRead`, `unmarkRead`).
  - An added day is saved at the percentage the reader had reached by then (0% before any), so a past day never changes today's progress. Once per book and day.
  - A TBR book moves to Reading, started on that day. Logging a day before a read's start moves the start back to it, so it's always the earliest day read; an unknown start stays unknown.
  - Unticking a book deletes its updates from that day, progress included. If the current read started that day, its start moves to the next day read, or stays when there's none. The book stays on its list.
- How much was read in a day is worked out, not stored: where the day ended less where the read's day before it ended. So the first update counts everything up to it, and a book marked Finished without a last update leaves its last stretch out.
- A document with days read isn't deleted when merging it with the public book (8.3b), as one with reads isn't.

## 9b — Charts

✅ 9b1 and 9b3–9b8 built, 9b2 moved to Phase 11; no question pending for these. Split by the user on 2026-12-26 into one step per chart, following the places marked in `components/pages/dashboard/index.tsx`. **One step at a time, in this order; each stops for the user's go-ahead.** It replaces the first 9b (books read by year) and 9c (books read by genre), now 9b1, 9b4 and 9b6.

**The same in every step**

- **A finished read** is a `ReadThrough` with `outcome = FINISHED`, counted by its `endedAt`, so a reread counts again. One with no date is never given one: it's left out, with no line about it (removed by the user from 9b1, 2026-12-26).
- **Where the code goes:** the query in `stats.model.ts` (filtered by `userId`), the counting in `stats.rules.ts` (pure), one function per chart in `stats.service.ts`, types in `stats.type.ts`. Charts over the same finished reads share one query, read once per request (React `cache`).
- **On the page:** its own folder or file in `components/pages/dashboard/`, inside `components/common/Frame.tsx` (the titled box), a Server Component in `<Suspense>` with a skeleton of the same height, replacing its marked box. A drawn chart is a small client component given only its numbers.
- **Layout:** the marked place from `md` up, the full width on phones.
- **Accessible:** a heading, the same numbers as text for screen readers, never colour alone (labels or values too), keyboard reach for anything interactive, light and dark.
- **Empty state** for a new reader.
- **Tests:** the rule, the service (model mocked), the model's `userId` scoping, and the component (with data, empty, axe). Then checked at 320px, 390px and 1000px.

### 9b1 — Year count and goal (chart 1)

1. The number of books finished this year against the yearly goal: "11 of 24 books", with a progress ring or bar. No chart library needed.
2. A year-only or month-only date still counts in its year.
3. **The goal belongs to one year** (decided by the user, 2026-12-26). A new year starts with none, and past years keep theirs.
4. **No goal for this year:** the chart shows the count and a small form to set the goal there. **Once it's set,** the chart shows only the progress; past the goal, the real count with the ring full.
5. **Changing it:** a "Reading goal" section in Settings → Profile (`components/pages/settings/Profile/`), which also sets it when there's none. A whole number from 1 to 1,000. Both places use the same form and server action.
6. **Data:** Phase 11's `ReadingGoal` table, built now for books per year only (additive migration with row-level security, one yearly books goal per reader and year), in a new `src/server/goals/` module: `reading-goal.model.ts`, `goal.service.ts`, `goal.controller.ts` (`requireUser`), `goal.schema.ts` (zod). The server works out the year; it isn't taken from the form. Phase 11 adds the other metrics and periods. Progress is computed, never stored.
7. **For the user:** apply the migration locally and on Supabase before deploying. `/privacy` is checked, since a goal is new stored data.
8. Also here: "Currently reading", beside this chart, goes full width on phones.

✅ Built on 2026-12-26 (to check signed in, with its migration applied).

**Outcome**

- `ReadingGoal` (migration `20261226220000_add_reading_goals`, with RLS): metric, period, first and last day, target; one per reader, metric and period. Its enums hold only `BOOKS` and `YEAR` for now, for Phase 11 to extend.
- `src/server/goals/` (`goal.rules.goalYear` / `goalPercent`, `goal.schema.parseGoal`, `reading-goal.model.ts`, `goal.service.ts`, `goal.controller.setYearlyGoal`) and `stats.service.getYearProgress`. "This year" is the UTC year.
- `components/pages/dashboard/YearGoal/`: a ring drawn in SVG with "11 / 24" and, under it, "13 books to go" (or "Goal reached!"). With no goal, the count and `common/GoalForm.tsx`, the same form as Settings → Profile → "Reading goal".
- A goal can be changed but not removed.
- The light theme's `--destructive` is slightly darker: as small text on the page background it was under 4.5:1, for "Track progress" errors too.
- `/privacy` mentions the goal.

### 9b2 — Percentage read per day

Removed by the user on 2026-12-26, after it was built: it belongs in the journal only, not on the dashboard. Moved to [Phase 11](phase-11-journal.md), "Journal UI". The other steps keep their numbers.

### 9b3 — Month calendar of read books (chart 3)

1. This month as a grid, with the covers of the books on each day (open question 18), and previous and next month buttons, never past this month.
2. Several books on one day: their covers in a pile; the day opens the full list. Books with no real cover use `BookCover`'s `title`, as in the carousel.
3. "Today" is the reader's own day (`hooks/useToday.ts`). Other months load through a read-only server action (validated month, `requireUser`), so `stats` gets a small controller.
4. No chart library: a plain grid, or `ui/calendar.tsx` with a custom day if it fits. Each day is named in full for screen readers.

✅ Built on 2026-12-26 (to check signed in; no migration).

**Outcome**

- `stats.model.listMonthBooks` (books logged as read on a day of the month) → `stats.rules.calendarDays` → `stats.service.getReadingMonth`. Only logged days count (the user, 2026-12-26): a book finished on a day that wasn't logged isn't shown.
- `stats.controller.loadReadingMonth` loads the other months, checked by `stats.schema.parseMonth` (1900 up to the current month).
- `components/pages/dashboard/ReadingCalendar/`: a plain table, weeks from Sunday. Every day is an outlined tile, filled in gold when something was read, with a darker outline on today. A read day shows its covers in a pile, as in Fable (the user's screenshot, 2026-12-26): up to three, the first in front on the right, then "+N". Finished books come first, and are marked in the day's list; clicking the day opens the day's books, each linking to its page.
- **Layout** (the user, 2026-12-26): once the dashboard itself is 48rem wide (a container query, so the sidebar counts), the calendar is on the right, as tall as the month and format charts, which are stacked on its left. Narrower, everything is in one column and it comes first. Its weeks share the height, so a month of 4 to 6 weeks fits the same frame, and the covers are larger where the calendar is wide.

### 9b4 — Books read by month (chart 4)

After Fable's chart (the user's screenshot, 2026-12-26): a row per month, January to December, each with a bar holding the covers of the books finished in it. No count beside it: it's in the title of the list the bar opens, "December 2026 - 7 books" (the user), and in the bar's name for screen readers.

✅ Built on 2026-12-26 (to check signed in; no migration).

**Decided by the user:** this year only; clicking a month opens its books, as in the calendar; no heading with the year's total, which the goal has; reads with only a year, or no date, are left out with no message; a book finished twice counts twice.

**Outcome**

- `stats.model.listFinishedReads` → `stats.rules.finishedByMonth` → `stats.service.getFinishedByMonth`, over the same year as the goal.
- `components/pages/dashboard/BooksByMonth/`, with no chart library. A full bar is the fullest month, or five books when no month has more. The covers are whole and overlap, closer together in a fuller month, with the last one on top (the user, 2026-12-26). `dashboard/BookList.tsx` is the list a month and a calendar day open.
- `BookCover` shows the placeholder for Amazon's generic icons and single-pixel images everywhere (the user, 2026-12-26), not only where it's given a `title`. The title is still written on it only in the carousel and the calendar.

### 9b5 — Books read by format (chart 5)

✅ Built on 2026-12-26 (to check signed in; no migration).

**Decided by the user:** a donut; a book owned in several formats counts in each, since nothing records which one was read; books with no format are "Not owned", shown only when there are some.

**Outcome**

- `stats.model.listFinishedFormats` → `stats.rules.formatBreakdown` → `stats.service.getFormatBreakdown`: the same reads as the goal's count, this year.
- `components/pages/dashboard/BooksByFormat/`: shadcn's `chart` (`components/ui/chart.tsx`, `recharts` 3.11.3) as a donut (`Donut.tsx`) with the books finished in the middle, and a legend. The user took the counts out of the legend: hovering a part shows its count. `Frame`'s `info` note, beside the title, says when a book counts in several.
- `--chart-3` to `--chart-5` in `globals.css` now come from the app's palette (the user, 2026-12-26). The five are told apart by color-blind readers; `--chart-5` is under 3:1 in light mode, so it's for "other" and needs a label. Each format keeps its color in both themes: ebook blue, physical gold, audiobook the text color (navy or cream).

### 9b6 — Genre breakdown (chart 6)

✅ Built on 2026-12-26 (to check signed in; no migration).

**Decided by the user,** after Fable's "Most read genres": one genre per read, the one the card shows; the top 4 and "Other", which also has the books with no genre; the most read genre as the headline, "so far this year" under it, and nothing in the ring's middle.

**Outcome**

- `stats.model.listFinishedGenres` → `library/book-topics.rules.shownGenre` (taken out of `shownTopics`) → `stats.rules.genreBreakdown` → `stats.service.getGenreBreakdown`: the same reads as the goal's count. Ties go by name.
- `components/pages/dashboard/BooksByGenre/`, with each genre's books in the legend. `Donut.tsx` moved up to `dashboard/`, shared with the format chart. Colors go by place, not by genre.
- **What's in "Other"** (asked by the user, 2026-12-27): hovering or tapping "Other" in the legend lists its genres, the most read first, with "No genre" last (`GenreBreakdown.other`).
- One local book ("The MacGregors") had two genres: it was enriched on 2026-11-21, minutes before the limit went from 3 genres to 1 (`559f72e`). Historical Fiction was removed from it locally on 2026-12-26 (the user kept Romance). Supabase wasn't checked for others.

### 9b7 — Author breakdown (chart 7)

✅ Built on 2026-12-26 (to check signed in; no migration).

**Decided by the user,** after Fable's "Most read authors": the most read author as the headline and a bar per author with its number of reads; only authors with 2 or more. Finished reads, so a reread counts as a second. From the plan: a book with several authors counts for each, and the top 8, then "and N more authors".

**Outcome**

- `stats.model.listFinishedAuthors` → `stats.rules.authorBreakdown` → `stats.service.getAuthorBreakdown`: the reader's own authors over the catalog's, this year. Names are joined by `books/dedupe.normalizeAuthorName` and written as on the latest read.
- `components/pages/dashboard/BooksByAuthor/`: plain bars, no chart library, on a scale of at least 5 reads. The count goes beside a bar too short for it.

### 9b8 — The top line, the year picker and goals by year

✅ Built on 2026-12-26 (to check signed in, with its migration applied).

**Decided by the user**

- "Welcome, name" goes and nothing replaces it: the line only has the year select, on the right. The page keeps a heading for screen readers, not shown.
- The select starts on the current year. Its options go from the year of the first finished book to the current one, and from 20 December to the following year too.
- Every section follows the year except the reading log ("Currently reading" and its streak). The year isn't kept: not in the address, and a reload starts on the current one.
- Settings → Profile has a "Goals" section with books per year, books per month and percentage per day: a block for this year and, from 20 December, one for the next (the user's layout). Each block's Edit button turns that year's goals into fields.
- The dashboard's goal box has tabs for the three goals, and the one picked is remembered. Percentage per day is the total read that day across books.
- With no goal, a past year shows only the count; this year and the next show the form to set one.

**Outcome**

- **The year:** `YearView.tsx` (client) has the select and shows this year's sections, sent with the page, or another year's through `dashboard.controller.loadDashboardYear`, which returns `YearSections.tsx` already rendered. The server checks the year against `stats.service.getDashboardYears` (`stats.rules.yearOptions`). `year-text.ts` words the year in the charts.
- **The calendar** opens on December of a past year and January of the next; its arrows still work.
- **Goals:** `ReadingGoal` keeps one goal of each kind per reader and year. Migration `20261226230000_add_month_and_day_goals` adds the enum values `PERCENT`, `MONTH` and `DAY`. `goal.controller` has `setGoal` (dashboard), `saveGoals` (settings, one year at a time, a blank field removes the goal) and `rememberGoalTab` (cookie `goalTab`).
- **Goal box** (`YearGoal/`): the tabs, beside the frame's title, are only for this year; another year shows its yearly goal. `stats.service.getRecentProgress` sends the months and the latest days, and the browser picks the reader's own. `GoalForm` moved here from `common/`, since settings has its own `Profile/YearGoals.tsx`.

**For the user:** apply the migration locally and on Supabase before deploying.

## 9d — Using the extension

1. A short card: what the extension does (imports the Kindle library into the ebook TBR), then three steps: install it, create a token, open Amazon's "Manage Your Content and Devices" page and click the extension.
2. **Install link:** the Chrome Web Store address, from a new `NEXT_PUBLIC_EXTENSION_URL` variable (documented in `.env.example`). Until the extension is published (Phase 12) the link is hidden and the card says to load it unpacked.
3. **Token link:** `/settings?tab=tokens`. The settings tabs don't read the URL yet, so `components/pages/settings/index.tsx` gets a `defaultValue` from `searchParams.tab` (`profile` or `tokens`, anything else falls back to `profile`).
4. The card can be dismissed, and comes back from a link in settings (see open question 5).

✅ Built on 2026-11-28 (to check signed in).

**Outcome**

- `components/pages/dashboard/ExtensionGuide.tsx`, in the dashboard's first slot: what the extension does and three steps (install, or load unpacked while `NEXT_PUBLIC_EXTENSION_URL` is empty or not `https://`; "Create a token" → `/settings?tab=tokens`; Amazon's Manage Your Content and Devices page, on amazon.com).
- Dismiss: the card's ✕ calls `dashboard/dashboard.controller.hideExtensionGuide` (httpOnly `extensionGuide=hidden` cookie, a year), with a toast saying where to bring it back. When hidden, Settings → Extension tokens shows "Show the extension guide on the dashboard" (`showExtensionGuide`: clears the cookie, opens `/`). Cookie name and parsing in `dashboard/extension-guide.rules.ts`; `Dashboard` reads the cookie and the store address. *(Since F18, 2026-12-31, nothing brings it back: the guide is always in the settings.)*
- Deviation: a small `src/server/dashboard/` module (rules and controller) holds the cookie, since `stats` has no mutations.
- Settings opens on `?tab=` (`profile` or `tokens`, anything else Profile).
- Tests: the rules, the controller, the card (steps, unpacked vs store, dismiss, axe), the settings tab, and the Tokens link.

## 9e — Books added per year, by type (chart)

➡️ Moved to [Phase 11](phase-11-journal.md) by the user on 2026-12-26: in the journal, not on the dashboard.

## 9g — The Librarian page

✅ 9g1, 9g2 and 9g3 built (2026-12-26). First asked by the user on 2026-12-19 as suggestions on the dashboard; **on 2026-12-26 the user made it a page of its own, the Librarian, that picks one book to read next from the TBR.**

**Decided by the user**

- Three ways to pick, always one book, always from the reader's own TBR:
  1. **Questions:** the mood, a genre and trope from those the TBR has, something long or something fast, and whatever else is useful.
  2. **Any book:** a random pick, for "I don't know what I'm in the mood for".
  3. **Dice:** choose up to 4, 6, 8, 10, 12 or 20 books from the TBR and roll an animated die with that many sides (a cute dice set) to pick one.
- Rules only: no Claude, no cost, nothing sent anywhere.
- Every account has it.
- One Librarian: Phase 16's chat is added to this same page later, for the allowed account only.

**In every step**

- A new module, `src/server/librarian/`: the picking in pure `*.rules.ts` (chance is passed in, so tests are exact), the reads through existing library models filtered by `userId`, and a controller that authenticates and validates. The server picks, and only ever from the reader's TBR.
- The reader's own genre, trope, tags, authors and cover over the catalog's (`library/book-topics.rules.ts`). Private documents are included: nothing leaves the app.
- No new tables unless question 32 asks for one.
- Axe and keyboard checks, phone and desktop, light and dark.

### 9g1 — The page and the random pick

1. `/librarian`, in the sidebar and the phone tab bar (question 28), with its own title.
2. The three ways to pick, and "Any book" working: the result shows the cover, title, authors, genre, trope and length, with "Start reading", "Pick another" and a link to the book's page.
3. "Start reading" moves it to Reading through the existing controller.
4. An empty TBR says so, with a link to add books.

✅ Built on 2026-12-26 (to check signed in; no migration).

**Outcome**

- `src/server/librarian/`: `librarian.rules.pickAny` (chance passed in), `librarian.model` (the TBR's ids and count), `librarian.service.pickAnyBook` (picks on the server, then `library.service.getBookDetails`) and `librarian.controller`.
- `components/pages/librarian/`: `AnyBook.tsx` and `PickedBookCard.tsx`, for the other two ways to reuse. The books picked are only remembered while the page is open; once the whole TBR was seen it says so and starts over, never with the same book twice in a row.
- "Start reading" sets no start date, like the dashboard's TBR dialog: the first "I read today" does.
- **Deviation:** the page only shows "Any book"; the questions and the dice appear when they're built (the user: "no questions or dice yet").
- `LENGTH_LABELS` moved to `components/common/length-labels.ts`, shared with the book's page.

### 9g2 — The questions

1. One question at a time, each with an "Any", and only answers the TBR can meet are offered.
2. Proposed: mood (question 29), genre, trope (from the genre picked), length, format owned, and a series or a standalone.
3. A pure rule scores each book by the answers it matches and picks at random among the best, so the same answers don't always give the same book. When nothing matches everything, it gives the closest and says what doesn't match.
4. **The data allows it:** on the user's local TBR of 206 books (2026-12-26), all have a length category and tags, 191 a genre and 121 a trope. Only 2 have a page count, so length goes by category, never by pages.

✅ Built on 2026-12-26 (to check signed in; no migration).

**Outcome**

- `librarian.rules.ts`: `MOODS` (what each mood stands for), `traitsOf` (the answers each book meets), `questionsFor` and `pickByAnswers`.
- **Each question offers only what still leaves a match** for the answers before it, and isn't asked once no answer could narrow them. Fixed on 2026-12-26 after the user's check: the answers were offered from the whole TBR, so 98% of random answer sets had no full match and got a merely close book.
- **The format, the mood and the series weigh the most** (the user, 2026-12-26: "some questions have more weight than others, like standalone or funny", then the format too): they're asked first, the format before all since most of the TBR is ebooks and it would rarely be asked later, so no later answer can cost them, and they outweigh the rest when picking the closest.
- `components/pages/librarian/Questions.tsx`, above "Any book", with an "Any" at the end of each question's options (instead of a Skip button, the user, 2026-12-26), Back, and "Pick a book now" once something is answered. `use-pick.ts`, `PickResult.tsx` and `PickButtons.tsx` are shared with "Any book", for the dice to reuse.
- "Pick another" stays within the books meeting every answer, then starts over. The closest book, with what it misses, is only for a TBR that changed since the page opened.
- Length is asked as fast (novella and short), in between (medium) or long.
- **Series are a guess,** since nothing saves them: a tag ("series", "sequel", "trilogy"…) or the title ("Book 2", "#1") means a series; a "standalone" tag, or no sign of a series and no other TBR book by the author, means a standalone. The rest are unknown and meet neither.

### 9g3 — The dice

1. Choose the die (4, 6, 8, 10, 12 or 20 sides), then the books: a searchable list of the TBR with checkboxes, like the streak log's dialog.
2. Each book gets a number, shown beside it. The server rolls; the animation ends on that number and shows the book.
3. Fewer books than sides: question 30.
4. With reduced motion set, the die shows its result without rolling. The result is announced to screen readers.
5. How it's drawn: question 31.

✅ Built on 2026-12-26 (to check signed in; no migration, no new dependency).

**Outcome**

- `components/pages/librarian/Dice/`: `Die.tsx` (the six dice as SVG, in light colors from the palette), `DiceBooksDialog.tsx` and the section itself, below "Any book".
- `librarian.rules.rollDie` rolls on the server and returns every number, so the die can show the empty ones. After two empty numbers the next roll lands on a book, so nobody waits long; every book stays equally likely.
- **The die is the button** (the user, 2026-12-26: on a phone the die was too low and its button lower still): tapping it rolls, and the page scrolls to the result when it's off the screen.
- **The chosen books are a carousel of numbered covers** (`DiceCovers.tsx`, shadcn's `ui/carousel.tsx`), swiped when they don't all fit, and the title written on generic covers as in the reading tracker. The one rolled is outlined, and the carousel moves to it.
- **The number of books decides the die** (the user, 2026-12-26: no choosing the die): the reader only chooses 2 to 20 books, and `librarian.rules.dieFor` gives the smallest die with a number for each. This replaces step 1 above. A book being read comes off the die, which can make it a smaller one.
- `BookSearch.tsx` moved from the dashboard to `components/common/`, shared with the streak log and the TBR dialog.
- The roll is an `animate-die-roll` animation in `globals.css`; with reduced motion the result shows at once.

## 9f — Closing

1. `/privacy` covers what this phase stores (reading progress, the yearly goal).
2. Check every section signed in, on a phone width and a desktop width, with an empty account and with the real library.
3. Mark the phase done here and in `README.md`, with an "Outcome" section.

**Done when**

- A book's details open from a shelf card and from the dashboard, with its actions, and pass the axe and keyboard checks.
- `/` shows every section with real data and sensible empty states.
- The stats tests pass, including rereads, undated reads, year-only dates, reader-edited genres and multi-format books.
- `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` pass.

✅ Done on 2026-12-26.

**Outcome**

- `/privacy` already covered the days read, the progress and the goals; it now also says how a book is tracked is stored.
- Browser tests (`e2e/dashboard.spec.ts`), at desktop and phone sizes: every section with books and for a new reader with none, a book's details opened from the dashboard, and a roll of the dice. All 102 browser tests pass, on Chromium build 1254 (Playwright 1.65.0 asks for 1255, which isn't installed).
- They found two buttons whose `aria-label` left out text shown inside them, a calendar day and the die. Both now have hidden text instead.
- Checked signed in on an iPhone simulator with a small test library: every section, the dice, "Start reading" and tracking by page. Two fixes: the page scrolls to the die once the books are chosen, and to the tracking form when it opens; both could open off the screen.
- `/` and `/librarian` checked by the user with the real library, on a phone and a computer.
- The dashboard's yearly totals match separate counts of the local database, for its 3 accounts.

**Left, for the user**

- Before deploying, apply the phase's migrations on Supabase, if they aren't yet: `20261226200000_add_reading_sessions`, `20261226210000_add_user_book_track_by`, `20261226220000_add_reading_goals` and `20261226230000_add_month_and_day_goals`.

## Open questions

0. **Book details (9.0): a page or a dialog?** Decided on 2026-11-28: a page at `/books/<id>`, cover, title and actions first on a phone, the synopsis folded.

1. **Chart library.** Decided on 2026-12-26: shadcn's `chart` with `recharts` (3.11.3 was tried and works), added with 9b5. Recommended: shadcn's `chart` component (`npx shadcn add chart`), which brings `recharts` as a dependency and uses the theme tokens. The alternative is hand-written SVG bars with no new dependency. Which one?
2. **"Added per year": which date?** Decided on 2026-12-28 as recommended (built in Phase 11i3). `acquiredAt` (when you got the book, Amazon's purchase date) with `addedAt` as fallback, or `addedAt` alone (when it entered Inkwell, which puts the whole Kindle import in one year)? Recommended: `acquiredAt`, falling back to `addedAt`.
3. **"Per type": format or source?** Decided on 2026-12-28 as recommended. Format (ebook / physical / audiobook / not owned) or how it was added (Amazon import, search, ISBN, manual)? And should a book in two formats count in both? Recommended: format, counting in each.
4. **Which shelves count in "added"?** Decided on 2026-12-28: only owned books. Every book, or only owned ones (leaving the wishlist out)?
5. **Extension card:** Decided on 2026-11-28: dismissible, remembered in a cookie, back from a link in settings.
6. **Which period for charts 4–7 (9b4–9b7)?** Decided for 9b4 and used for 9b5–9b7 on 2026-12-26: this year only. This year only, or a year picker for the four of them together (with "All time")? Recommended: this year first, as 11 of the 13 finished reads in the local library are from 2026; a picker once there is more than one year to look at.
7. **Progress (9a1): what's measured?** Decided on 2026-12-26: page, percentage, time listened or time remaining, by format. Pages, a percentage (Kindle shows one), or either, chosen per book? Audiobooks by time listened? Recommended: pages when the book has a page count, otherwise a percentage; time for audiobooks.
8. **Progress (9a1): where is it kept?** Decided on 2026-12-26: a sessions table, each update a dated row holding only a percentage. A column on `ReadThrough` (the latest value only), or the start of Phase 11's reading sessions now (each update a dated row, progress being the latest)? Recommended: Phase 11's session table, so the history isn't lost and the journal builds on it rather than migrating.
9. **Progress (9a1): where is it updated?** Decided on 2026-12-26: on the dashboard only (first both; the book's page stays free of journal information). On the book's page only, or also straight from the dashboard card (a quick "update progress")?
10. **Suggestions (9g): from where?** Decided on 2026-12-26: only the TBR, one book at a time. Only books already on the TBR ("what to read next"), new books to discover, or both in two rows?
11. **Suggestions (9g): how are they picked?** Decided on 2026-12-26: rules only. Plain rules on genres, tropes and tags (free, instant), Claude (better reasons, a cost per refresh), or rules first with Claude writing the reasons? Recommended: rules for the TBR; Claude only for new books.
12. **Suggestions (9g): new books from where?** No longer applies (2026-12-26): only TBR books. Open Library and Google Books searches by the reader's genres and authors, or Claude's own knowledge checked against them so only real books are shown?
13. **Suggestions (9g): dismiss and refresh?** Replaced by question 32 (2026-12-26). Can the reader hide a suggestion ("not interested") so it never comes back, and ask for new ones?
14. **Suggestions (9g) and the AI librarian (Phase 16):** Decided on 2026-12-26: one page, the chat is added to it in Phase 16. keep them separate, or let the librarian explain or extend the dashboard's suggestions later?
15. **The goal (9b1): where does it come from?** Decided on 2026-12-26: built now, one per year, set from the dashboard when there's none and edited in Settings → Profile. Goals are planned for Phase 11. Build the yearly books goal now, set from the chart; or show only the count until Phase 11? Recommended: build it now, on Phase 11's table.
16. **Percentage per day (now Phase 11): several books on one day?** Decided on 2026-12-26: a segment per book, stacked. Added up (20% of one and 90% of another is 110%), one coloured segment per book, or the day's average? Recommended: a segment per book, stacked, so the total is honest and each book can be seen.
17. **Percentage per day (now Phase 11): how many days?** Decided on 2026-12-26: 14 on phones, 30 on wider screens. The last 7, the last 30, or this month? Recommended: the last 14 on phones and 30 on wider screens.
18. **Month calendar (9b3): which books on a day?** Decided on 2026-12-26: the books logged as read that day, with their covers in a pile. Every book read that day (from the streak log), or only the ones finished that day? Recommended: every book read, with finished ones marked.
19. **By format (9b5): a book owned in several formats?** Decided on 2026-12-26: it counts in each. Count it in each, go by how it was tracked (time means audiobook, but pages could be ebook or physical), or ask which format was read when finishing a book (a new field on `ReadThrough`)? Recommended: count it in each for now, and say so on the chart.
20. **By author (9b7): books with several authors?** Built on 2026-12-26 as recommended: each. Count for each author, or only the first? Recommended: each.
21. **Books added per year (9e):** Decided on 2026-12-26: moved to the journal (Phase 11). keep it as an eighth chart, or drop it? Questions 2–4 only matter if it stays. Recommended: drop it.
22. **The top line (9b8): what replaces "Welcome, name"?** Decided on 2026-12-26: nothing, only the year select on the right. Options given on 2026-12-26: the picked year as the title ("Your 2026 in books"), a sentence with the year's numbers, a greeting by the time of day, or only "Dashboard". Recommended: the picked year as the title.
23. **Year picker (9b8): what makes a year "read"?** Built on 2026-12-26 as recommended: a finished read. The earliest finished read, or also books started or logged that year? Recommended: finished, since that's what the charts count.
24. **Year picker (9b8): does the calendar follow it?** Decided on 2026-12-26: yes, like every section but the reading log. Jump to that year (December, or the current month for this year), or stay on its own arrows? Recommended: jump, and keep the arrows.
25. **Year picker (9b8): is the picked year kept?** Decided on 2026-12-26: no. In the address (`?year=2025`, so back and reload keep it) or back to the current year on every visit? The shelf's filters were taken out of the address on purpose, so this needs asking.
26. **Goals in settings (9b8): what should change?** Decided on 2026-12-26: books per year, books per month and percentage per day, for this year and the next. The user asked to be asked at this step. For example: a goal for each year in a list, or a year select beside the goal; whether past years' goals can be edited; and whether next year's can be set from 20 December.
27. **A year with no goal (9b8): what does the goal chart show?** Decided on 2026-12-26 as recommended. Only the count for a past year, or the form to set one as for this year? Recommended: only the count for past years, the form for this year and the next.
28. **Librarian (9g1): in the phone tab bar?** Built on 2026-12-26 as recommended: a tab. Moved to "More" on 2026-12-27 for the Journal's tab (11a4). A fourth tab beside Home, Shelves and Add, or only under "More"? Recommended: a tab.
29. **Librarian (9g2): what moods?** Built on 2026-12-26 as proposed. Books have no mood saved, so each mood stands for certain genres, tropes and tags. Proposed: Cozy (cozy, small town, sweet romance), Funny (humor, romantic comedy), Romantic (romance, slow burn), Dark or tense (suspense, crime, thrillers), Magical (fantasy, magic, paranormal), Emotional (family drama, coming of age).
30. **Librarian (9g3): fewer books than sides?** Built on 2026-12-26 as recommended: it rolls again by itself. For example 5 books on a 6-sided die: roll again by itself when it lands on an empty number, or require exactly as many books as sides? Recommended: roll again by itself, as part of the animation.
31. **Librarian (9g3): how is the die drawn?** Built on 2026-12-26 as recommended: illustrated. Flat illustrated dice in the app's colors that tumble and land (no new dependency), or real 3D dice (needs a 3D library, a much heavier page)? Recommended: illustrated.
32. **Librarian: remember past picks?** Built on 2026-12-26 as recommended: only in the same visit. So "Pick another" never repeats one in the same visit (nothing stored), or for good, with a "not now" that hides a book for a while (a new table)? Recommended: only in the same visit.
33. **Librarian: books later in a series?** Built on 2026-12-26 as recommended: left to the reader. Nothing saves a book's place in its series, so book 3 can be picked before book 1. Leave it to the reader, who can pick again? Recommended: yes.
