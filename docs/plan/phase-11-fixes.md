# Phase 11 fixes — Before going on with the journal

[← Plan overview](README.md) · [Phase 11](phase-11-journal.md)

✅ Built, not yet checked in a browser: F1 to F7 (2026-12-28). Asked by the user on 2026-12-28, to be done before Phase 11 goes on. Seven steps, one at a time, each waiting for the user's OK. A step's open questions (at the end) are answered before it starts.

**Applies to every step**

- **Build on what's there;** pure logic in a `*.rules.ts`, tested directly. Tests follow the "Directory layout" rule in `AGENTS.md`.
- Each step ends with `npx tsc --noEmit`, `npm run lint` and `npm test` passing, and a commit message. The user runs `npm run build` at the end.
- **No migration** in F1 to F7.

| Step | What | Needs an answer first |
|---|---|---|
| F1 ✅ | Finished shelf by year | answered |
| F2 ✅ | Percentages rounded down | answered |
| F3 ✅ | Best streak on the calendar | answered |
| F4 ✅ | "I read today" opens the progress form | answered |
| F5 ✅ | Time fields move like the date fields | answered |
| F6 ✅ | The calendar's days | none |
| F7 ✅ | Series tracker | answered |

**Next round** (⏳ not started):

| Step | What | Needs an answer first |
|---|---|---|
| F8 | Replace a book with another edition | questions 9 to 12 |
| F9 | Filter by book length | questions 13 and 14 |

## F1 — Filter the Finished shelf by year

The years in the filter popup, on the Finished tab only: each year with a finished book, newest first. (Planned as a select beside it; the user asked for it inside the popup on 2026-12-28.)

1. **Filter:** `year` in `ShelfFilters`, `parseShelfFilters`, `shelfHref` and `hasFilters` (`library/shelf-filters.ts`), read only for the Finished shelf. It lives in `BooksContext` like the other filters, never in the address, and leaving the shelf drops it.
2. **Query:** `UserBookFilter.year` in `library.model.userBookWhere`: a finished read that ended in that year. A book finished in two years shows in both.
3. **Order:** with a year picked, "Read: newest first" goes by the finish date in that year, not by a later reread's.
4. **Years:** `library.service.listFinishedYears`, loaded by the shelves page with the topics.
5. **Chips:** a "Year" row in the popup (`TopicFilter`), one year at a time; pressing it again clears it. Changing it goes back to page 1; the search, formats and topics keep it, and "Clear filters" clears it.
6. **Tests:** parsing and links, the year ignored on other shelves, the query scoped by `userId`, a reread in two years, the order, and the chips (keyboard, axe).

**Done when:** picking 2025 shows only the books finished in 2025, and the count matches the dashboard's for that year, apart from rereads (the dashboard counts each read) and books no longer on Finished.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F1)**

- A "Year" row first in the filter popup (`BookShelf/TopicFilter/`), with the years and "No date" last, only when some finished book has no finish date.
- `library/finished-years.rules.ts` for the years, `UserBookFilter.finishedIn` for the query, and `year` in the shelf's filters.
- It counts in the number on the filter button, and "Clear filters" clears it too.
- A year stays in the list while it's picked, even when its last book leaves it.

## F2 — Percentages rounded down

**Cause:** each day's amounts are added with their decimals and only the total is rounded, so 20.6% + 5.5% shows as 20% and 5%, but 26% in total.

**Decided by the user:** the exact position stays saved (`ReadingSession.percent`), so page 96 of 351 still comes back as page 96. What was read on a day is rounded down for each book first, and only those whole numbers are added.

1. **Round in one place:** `journal/progress.rules.readingDays`, per read and day, with `wholePercent`. The daily goal (`stats.service.getRecentProgress`) and the journal's reading tracker (`tracker.rules.trackerDays`) both use it, so they agree.
2. **Keep telling apart** a day with a little progress (0%) from one with none (no percentage), as the tracker does now.
3. **Tests:** 20.6 + 5.5 is 25; 10.6 is 10; two books and two reads on a day; under 1%; a correction back; float sums that fall just short of a whole number.

**Effect to know about:** small days lose their decimals, so a book's days can add up to less than 100%. Days already logged change too, since they're computed.

**Done when:** a day's total is always the sum of the percentages shown for its books, on the dashboard and in the journal.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F2)**

- `readingDays` gives whole percentages, and null for a day with no progress; the reading tracker and the daily goal only add them.
- The position in a book (`shownPercent`) is rounded down too: under the covers, in the message after saving, and in the form.
- Nothing saved changes, and there's no migration.

## F3 — Best streak of the year on the reading calendar

The longest run of days in a row in the year shown, beside the "Reading calendar" title (`Frame`'s `action`).

1. **Rule:** `stats.rules.bestStreak(days, year)`, pure, from the days any book was read (`stats.model.listReadingDays`, already used by the current streak).
2. **Service:** `stats.service.getBestStreak(userId, year)`, loaded by `ReadingCalendar` with its month. It follows the dashboard's year select, and updates when a day is logged.
3. **Loading:** the skeleton holds its place in the title's row.
4. **Tests:** no days, one day, two equal runs, a gap, a run over New Year, and the frame on a narrow phone.

**Done when:** the calendar shows the year's best streak, and changing the year changes it.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F3)**

- The streak's lightning icon and "12 days" beside the title; screen readers hear "Best streak: 12 days". Nothing in a year with no days read.
- `stats.rules.bestStreak` and `stats.service.getBestStreak`, from the same days as the current streak.

## F4 — "I read today" opens the progress form

Pressing "I read today" on a book already tracked in this read saves the day and opens the "Track progress" form at once. For any other, it stays as it is: the button becomes "Track progress" and the form stays closed.

1. **`TrackProgress.tsx`:** after `markReadToday` succeeds, open the form for that book if it was tracked. The form appears once the refreshed book says it was read today.
2. **Focus:** stays on the button, which becomes "Track progress" with `aria-expanded`, and the form scrolls into view as it does now.
3. **Safety:** nothing opens when saving fails, or when another book was picked meanwhile.
4. **Tests:** a tracked book, one never tracked, an error, and changing book while saving.

**Done when:** one press on a tracked book saves the day and shows the form with the last position in it.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F4)**

- `TrackProgress.tsx` opens the form when the current read has progress above 0%. A book only marked as read, or tracked only in an earlier read, stays closed.
- **Changing books** closes the form, and it stays closed on coming back (asked by the user on 2026-12-28).
- **Motion** (asked by the user on 2026-12-28): the form unfolds and folds away, fading, in 0.4 seconds, and the arrow turns with it. The space above it unfolds too, so nothing jumps. None with reduced motion.
- `e2e/dashboard.spec.ts` no longer presses "Track progress" when the form is already open. Not run: it needs the dev server.

## F5 — Time fields move like the date fields

Asked by the user on 2026-12-28. In the progress form, the hours and minutes ("1:05 / 9:49") should behave like Day, Month and Year (`PartialDateField.tsx`): Backspace in an empty field moves to the one before.

1. **Backspace** in empty minutes moves to the end of the hours, and deletes nothing there on the same press.
2. **Forward:** typing ":" (or a space, "." or "-") after the hours moves to the minutes and selects them. The hours don't move on by themselves, unlike a day: "1" can be the start of 10 or 100 hours.
3. **Zero padding stays:** "5" becomes "05" on leaving the minutes, but an empty field isn't filled in.
4. **Shared logic:** the separators in `lib/date-input.ts` are reused, with ":" for times only.
5. **Where:** `TimeInput` in `common/FormFields/TrackProgress.tsx`, for both the position and the audiobook's length.
6. **Tests:** Backspace in an empty and a filled field, in the first field, each separator, a separator in empty hours, and that nothing typed is lost.

**Done when:** a time can be typed and deleted from end to start without leaving the keyboard's number keys and Backspace.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F5)**

- `hooks/use-time-fields.ts`, used by the progress form and by the audiobook's length on the add and edit form (`AudioLengthField.tsx`).
- A separator is never typed into the field. Phone number pads have none, so there the minutes are reached with a tap; Backspace goes back as it does in dates.

## F6 — The calendar's days

Asked by the user on 2026-12-28, for the dashboard's reading calendar. Three looks, so the month stands out from the days around it:

| Day | Look |
|---|---|
| Of the month before or after | a border and its number, no fill |
| Of the month shown, nothing read | filled in a muted color, with its number |
| Of the month shown, read | as it is now: gold, with the covers |

1. **Days around the month:** `stats.rules.monthWeeks` gives them instead of empty cells, still only for the weeks the month has.
2. **They're only for looks:** no covers and nothing to press, even when something was read on them, and screen readers skip them, so a day isn't heard in two months.
3. **Muted days:** `CalendarDay.tsx`, with a theme color that keeps the number readable in light and dark. Days still to come are filled too. Today keeps its ring, filled or read.
4. **Tests:** a month starting on Sunday and one ending on Saturday (no days around it), December to January, a leap February, today in each look, and axe.

**Done when:** every cell of the calendar has a number, and the month shown can be told from the days around it at a glance.

✅ Built (2026-12-28). Not yet checked in a browser.

**Outcome (F6)**

- `CalendarDay.tsx`: `bg-muted` for the month's days with nothing read, and `OutsideDay` for those around it. Today's ring is only in its own month.

## F7 — Series tracker

- **Reported:** not all books appear, and only 10 showed when searching by author, too few for a series of 12 or 18.
- **Wanted:** choose the books while adding the series. The number of books is optional there. A number above the books chosen leaves faded squares; choosing more than the number raises it.

✅ Built (2026-12-28). Not yet checked in a browser, and `e2e/journal.spec.ts` was changed but not run.

**Outcome (F7)**

- "Add a series" has a "Choose books" button, which opens the second dialog (`ChooseBooksDialog.tsx`, shared with `SeriesBooksDialog.tsx`). "Done" goes back to the first, and "Add" saves the series and its books together (`parseNewSeries`, `series.service.addSeries`).
- With no number, there are as many squares as books, with no gaps. The most is still 60 books.
- The search shows up to 60 books (it was 50), and ignores accents, punctuation and how initials are spaced (`lib/book-search.ts`). Both also apply to the dashboard's "What did you read?", which uses the same search.
- **Order (asked by the user):** the chosen books are dragged by a handle (`hooks/use-drag-order.ts`, no library), or moved with the up and down arrows on it. It replaced the select of squares. Empty squares are in the list, and the books between make room instead of two changing places. The list scrolls by itself.
- **No jump on ticking a book:** the rows contain their checkbox's hidden input, which scrolled the dialog to its top (`BookSearch.tsx`, so also in the dashboard's and the dice's dialogs), and the dialog scrolls by what the list above grew (`hooks/use-steady-scroll.ts`). Both checked in Chromium with the dialog alone.
- **The 10 wasn't reproduced.** Nothing in the dialog stopped at 10; authors written in different ways are the likely cause, to be confirmed with the user's author.

## F8 — Replace a book with another edition

⏳ Not started. Asked by the user on 2026-12-28, for the next round of fixes: a document or book imported from Amazon can be replaced without losing what the reader has recorded about it, as with "The Turnout" and "Kingdom of Ash".

**Now:** only a personal document can be replaced, and only while adding the published book (8.3b). A book from Amazon's Books tab can't be, and nothing on a book's page starts it.

1. **Where:** "Replace with another edition" on the book's page, for documents and imported books.
2. **Finding the other one:** by title search, ISBN or scan, with the lookups the add form already has. Both are shown side by side before anything is saved.
3. **What stays:** the library entry itself, as in 8.3b (`changeUserBookBook`), so its status, formats, reads, progress, dates, own edits, series squares, challenges, books of the month, matrix choices and epitaph stay with it.
4. **What changes:** the book behind it: title, authors, cover, pages, ISBN, description. The old one is deleted only when it was the reader's own document; a shared book stays for its other readers.
5. **Importing from Amazon again** must not bring the old one back. A replaced book's ASIN isn't the new one's, so the import has to remember it, which probably needs a migration.
6. **Tests:** a document, a shared book, one with reads and progress, the new one already in the library, another reader's book refused, importing again, the keyboard and axe.
7. **Done when:** both of the user's books can be replaced, with their reads and dates as they were.

## F9 — Filter by book length

⏳ Not started. Asked by the user on 2026-12-28, for the next round of fixes: Novella, Short, Medium, Large and No pages, in the shelf's filter popup, on every shelf.

1. **The lengths** are those the app has (`enrichment.rules.lengthFromPages`): Novella under 150 pages, Short under 250, Medium up to 500, Large over 500. "No pages" is a book with no page count.
2. **By which pages:** the reader's own page count over the catalog's, as everywhere else. `Book.lengthCategory` can't be used alone: it comes from the catalog's pages, or is the AI's guess when there are none.
3. **Filter:** `lengths` in `ShelfFilters`, `parseShelfFilters`, `shelfHref` and `hasFilters` (`library/shelf-filters.ts`), in the books context and never in the address, as with the year (F1). More than one can be ticked.
4. **Query:** `library.model.userBookWhere`, together with the search, the other filters and the sort.
5. **Tests:** 149, 150, 249, 250, 500 and 501 pages, the reader's own count over the catalog's, no pages, two lengths at once, with another filter, another reader's books, the keyboard and axe.
6. **Done when:** the five together show every book on the shelf, each in one of them.

## Open questions

1. **F1:** answered, below.
2. **F2:** answered, below.
3. **F3:** answered, below.
4. **F3:** answered, below.
5. **F4:** answered, below.
6. **F7:** answered, below.
7. **F5:** answered, below.
8. **F5:** answered, below.
9. **F8:** what is wrong with "The Turnout" and "Kingdom of Ash" now: the wrong edition, wrong details, or a document that never matched?
10. **F8:** is it offered for every book, or only for those imported from Amazon (recommended: every book, since a wrong edition can be added by hand too)?
11. **F8:** when the new one is already in the library with reads of its own, are the reads of both kept on it (recommended), or is the replacement refused?
12. **F8:** do the reader's own cover, authors and page count stay over the new edition's (recommended: ask when there are any), or go?
13. **F9:** the app says "Long" on a book's page and in the Librarian. Is it "Large" only in the filter, or everywhere?
14. **F9:** a book with no pages can have a length guessed by the AI. Is it under "No pages" (recommended, since it shows which books still need their pages), or under its guessed length?

### Answered (2026-12-28)

1. F1: the filter is on the Finished shelf, not in the series dialog. A reread shows in each of its years.
2. F2: keep the exact position, round each book's day down before adding.
3. F7: the 10 books were seen in the series tracker's dialog; how the tracker works will change, to be asked when the step starts.
4. F1: "No date" is one of the years, only when there are finished books without a finish date.
5. F2: the position in a book is rounded down too.
6. F3: a streak over New Year counts only the days in the year shown.
7. F3: an icon and "12 days", chosen from examples, and nothing in a year with no days read.
8. F4: only a book tracked in this read opens the form, so a reread stays closed until it's tracked once.
9. F5: Backspace stops at the hours of the length; it doesn't cross to the position.
10. F5: the add and edit form's audiobook length works the same way.
11. F7: "Done" in the second dialog goes back to "Add a series", which saves.
12. F7: at most 60 books in a series, and up to 60 shown by the search.
