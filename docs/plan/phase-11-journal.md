# Phase 11 — Journal

[← Plan overview](README.md)

Goal: the journal itself, on top of the MVP and its read history: reading log, reviews and goals.

## Journal backend

Goal: the journal itself, with dated reading log entries and a review when you finish.

**Already built in Phase 9a1 (2026-12-26):** `ReadingSession` with the day and a percentage only (pages and times are converted in `journal/progress.rules.ts`, the user's choice), and the "Track progress" form (`src/server/journal/`). Its columns differ from the ones below; extend that table (note, mood, minutes) rather than adding another.

**Steps**

1. **`ReadingSession` model:**
   - Fields: `userBookId`, `date` (date only), `startPage?`, `endPage?`, `percent?` (0–100), `minutes?`, `note?`, `mood?` (small enum or emoji string), `createdAt`.
   - Index on `(userBookId, date)`.
   - Validation: at least one of pages, percent, minutes or note must be set, and `endPage >= startPage`.
1b. **Current position, by format (all optional),** added at the user's request on 2026-11-08. Each kind of book shows its own measure of progress:
   - **Physical book or ebook:** the current page, recorded as the session's `endPage`.
   - **Ebook:** the current percentage, the session's `percent`.
   - **Audiobook:** the time remaining, in a new optional `ReadingSession.minutesLeft` field. Progress is then (`UserBook.audioMinutes` − `minutesLeft`) ÷ `audioMinutes`. The length comes from Phase 3e.
   - **Which format is being read:** a book can be owned in several formats, so add `ReadThrough.format BookFormat?`. It's chosen when a read starts, and defaults to the only format owned. The progress fields offered follow it.
   - **Quick update:** "Update progress" on the dashboard and on a Reading book's card records a session holding just that one value, so the history keeps every update and nothing else needs filling in.
   - **Validation:** a page no higher than the page count when it's known, a percentage from 0 to 100, and time remaining no more than the audiobook's length. All of them optional.
2. **`Review` model:**
   - Fields: `userBookId @unique`, `rating` (integer 1–10, displayed as half stars), `body?`, `favoriteQuote?`, `createdAt`, `updatedAt`.
   - A rating can only be added when the status is `FINISHED` or `DNF`.
3. **Progress helper:** `getProgress(userBook)` returns the latest page, percent or time remaining from the sessions, for the read's format. It converts to a percent when the page count (the reader's, then the catalog's) or the audiobook length is known.
4. **Finish-a-book flow:** one service function sets the status to `FINISHED` (through the status rules) and optionally creates the review and a final reading session, all in one transaction.
5. **Data access:** `logSession`, `updateSession`, `deleteSession`, `listSessions(userBookId)`, `upsertReview`. Each one checks that the `UserBook` belongs to the user.
6. **Tests:** session validation, progress calculation (pages vs percent, unknown page count), and that the finish flow is atomic.

**Done when**

- You can log progress, finish a book with a review, and see the progress value the UI will show, all from tests or a script.
- `npm run build` passes.

## Goals backend

Goal: flexible reading goals with progress that's always computed.

**Steps**

1. **`ReadingGoal` model** (the table comes with [Phase 9b1](phase-9-dashboard.md) and 9b8: books per year, books per month and percentage per day; this step adds the other metrics and periods):
   - Fields: `userId`, `metric` (`BOOKS | PAGES | MINUTES`), `period` (`YEAR | MONTH | CUSTOM`), `startDate`, `endDate`, `target`, `createdAt`.
   - Index on `(userId, startDate, endDate)`. Overlapping goals are allowed, for example a yearly books goal alongside a monthly pages goal.
2. **Default goal** (9b1 already asks for the yearly goal on the dashboard when there's none). On first sign-in, or the first visit in a new year, suggest (don't create) a `BOOKS / YEAR` goal for the current year. The UI in Phase 11 confirms it.
3. **Progress, `src/server/goals/progress.rules.ts`** (queries in `goal.model.ts`, orchestration in `goal.service.ts`). Computed, never stored:
   - `BOOKS`: the number of finished reads inside the goal's dates, so a reread counts. Reads with no date, such as those from a bulk move, don't count.
   - `PAGES`: pages read in the range, from the sessions. Falls back to `pageCount` for books finished with no sessions.
   - `MINUTES`: the sum of `ReadingSession.minutes` in the range.
   - Also returns "on track / behind" by comparing progress with the share of the period that has passed.
4. **Tests:** progress for each metric, including edge cases like books finished on the period boundaries and timezones (store dates as UTC calendar dates), and on-track math.

**Done when**

- The goal progress tests pass for all three metrics.
- `npm run build` passes.

## Journal UI

- **Dashboard** (built in [Phase 9](phase-9-dashboard.md)): add a quick "log progress" to its currently reading books, progress on the active goal, and recent log entries.
- **Lists**: on the MVP's TBR and Wishlist, add genre, trope, length and tag filters, sorting, drag-to-reorder priority for TBR (a `position` column on `UserBook`), and a "Pick my next read" random suggestion.
- **Book page**: metadata, AI tags, status changes (start, finish, DNF), reading log timeline, review.
- **Reading log**: quick entry (current page, percent or time remaining depending on the format, minutes, note, mood).
- **Percentage read per day** (moved from Phase 9b2 by the user, 2026-12-26: in the journal only, not on the dashboard): a bar per day with a segment for each book, stacked; 14 days on phones and 30 on wider screens. From `journal/progress.rules.readingDays`, which needs each book's whole history, since a day is measured from the update before it. A day read with no progress tracked gets a dot, and a first update, which counts everything up to it, says so.
- **Books added per year, by type** (moved from Phase 9e by the user, 2026-12-26: in the journal, not on the dashboard): a stacked bar per year, one segment per format (ebook, physical, audiobook, "not owned" for the wishlist), with the year's total above it. The year comes from `acquiredAt`, falling back to `addedAt`; the two stay separate in the data. Still open: [Phase 9](phase-9-dashboard.md)'s questions 2–4 (which date, format or source, which shelves).
- **Then vs now** (asked by the user, 2026-12-26): a section comparing this year with the previous one, side by side.
  - **What it compares** (chosen by the user, 2026-12-26): the number of books finished, their total pages, their formats, their genres and their authors. Nothing else.
  - **The same part of both years** (question 1): on 10 March, last year counts up to 10 March too, or this year would look behind until December. Last year's full total is shown beside it. On 29 February, last year counts up to the 28th.
  - **Changes in words as well as color:** "4 more than by this day last year", never a green or red arrow alone. Fewer isn't shown as bad.
  - **Missing data:** a figure last year has nothing for says "No data", not 0. With no finished book last year, the section says what it will compare instead.
  - **Total pages** are counted as on the dashboard ([Phase 10, 10.0c](phase-10-profile.md)), with the books that have no page count said for each year.
  - **Where it comes from:** `stats.service`'s yearly functions (10.0c's total, `getYearProgress`, `getGenreBreakdown`, `getAuthorBreakdown`, `getFormatBreakdown`), given an end date, and pure rules for the differences. Reads finished with only a month or a year known count only in the full total. Nothing is stored, and there's no migration.
  - **Tests:** the same-day cut (29 February, partial dates), the differences (more, fewer, equal, no data), queries scoped by `userId`, and axe on the section.
- **Challenges** (asked by the user, 2026-12-26): a section for reading challenges. ⏳ **To be defined with the user before any work on it:** nothing about it is decided yet (question 3).
- **Review**: shown when you finish a book. Rating, text and favorite quote.
- **Goals**: create or edit goals; the default yearly books goal is suggested on first login.
- Server Components plus Server Actions for mutations, Tailwind 4, mobile-first (you'll log reading from your phone).

## Open questions

1. **Then vs now, how much of last year:** up to the same day, with its full total beside it (recommended), or always the whole year?
2. **Then vs now, which years:** always this year and the previous one, as asked (recommended), or a select to compare any two?
3. **Challenges:** what is a challenge, who creates it (the reader, or ready-made ones), and how does it differ from a reading goal?

### Answered (2026-12-26)

- **Then vs now, what to compare:** the number of books, total pages, book formats, genres and authors.
