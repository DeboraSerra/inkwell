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
| F8 | Replace a book with another edition, or keep several | ✅ built (2026-12-31), not yet checked in a browser |
| F9 | Filter by book length and language | ✅ built (2026-12-31), not yet checked in a browser |
| F10 | Save the journal's pages as images | ✅ built (2026-12-31) |
| F11 | One year open at a time in the sidebar | ✅ built (2026-12-31) |
| F12 | No matrix message on the book of the month | ✅ built (2026-12-31) |
| F13 | Rows of 10 squares on the mosaic | ✅ built (2026-12-31) |
| F14 | The format's icon on the reading list | ✅ built (2026-12-31) |
| F15 | No matrix until two months have a book | ✅ built (2026-12-31) |
| F16 | Close the notebook in one click | ✅ built (2026-12-31) |
| F17 | Books by month: bars as long as their covers | ✅ built (2026-12-31) |
| F18 | The extension's guide in the settings | ✅ built (2026-12-31), question 27 open |
| F19 | Merge two books by hand | ✅ built (2026-12-31) |
| F20 | 12 random tropes on a trope card | ❌ cancelled (2026-12-31) |
| F21 | Author challenge | ✅ built (2026-12-31) |
| F22 | Genre challenge | ✅ built (2026-12-31) |
| F23 | A book from every decade | ⏸️ after 11.2e |
| F25 | Previous book challenge | ⏸️ after 11.2 |
| F26 | Custom challenge | ✅ built (2026-12-31) |
| F27 | Publisher tracker in the journal | ✅ built (2026-12-31) |
| F33 | Author tracker in the journal | ✅ built (2026-12-31) |
| F28 | Edit a percentage already saved | ⏸️ on hold (2026-12-31), question 41 partly answered |
| F29 | Booktris | ✅ built (2026-12-31) |
| F30 | The books on each card of the reading list | ✅ built (2026-12-31) |
| F31 | Portuguese titles in the challenges | ✅ built (2026-12-31) |
| F34 | The year's records look wrong as an image | ✅ built (2027-01-01), not yet checked in a saved image |
| F35 | The reader's timezone everywhere | ✅ built (2027-01-01) |
| F36 | Challenges on the dashboard | ✅ built (2027-01-01) |
| F37 | The Librarian favors books for active challenges | ✅ built (2027-01-01) |
| F38 | Physical books first in the challenges' suggestions | ✅ built (2027-01-01) |
| F39 | Turn off the journal's sections in the settings | ✅ built (2027-01-01) |
| F40 | Goals, and the dashboard's missing numbers, in the journal | ✅ built (2027-01-01) |
| F32 | A public home page (last), the shelves first | ✅ built (F32a to F32e 2026-12-31, F32f 2027-01-01) |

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

✅ Built (2026-12-31). Not yet checked in a browser. Asked by the user on 2026-12-28, for the next round of fixes: a document or book imported from Amazon can be replaced without losing what the reader has recorded about it, as with "The Turnout" and "Kingdom of Ash".

**Now:** only a personal document can be replaced, and only while adding the published book (8.3b). A book from Amazon's Books tab can't be, and nothing on a book's page starts it.

1. **Where:** "Replace with another edition" on the book's page, for documents and imported books.
2. **Finding the other one:** by title search, ISBN or scan, with the lookups the add form already has. Both are shown side by side before anything is saved.
3. **What stays:** the library entry itself, as in 8.3b (`changeUserBookBook`), so its status, formats, reads, progress, dates, own edits, series squares, challenges, books of the month, matrix choices and epitaph stay with it.
4. **What changes:** the book behind it: title, authors, cover, pages, ISBN, description. The old one is deleted only when it was the reader's own document; a shared book stays for its other readers.
5. **Importing from Amazon again** must not bring the old one back. A replaced book's ASIN isn't the new one's, so the import has to remember it, which probably needs a migration.
6. **Tests:** a document, a shared book, one with reads and progress, the new one already in the library, another reader's book refused, importing again, the keyboard and axe.
7. **Done when:** both of the user's books can be replaced, with their reads and dates as they were.

**Decided by the user (2026-12-31)**

- Every book can be replaced. When the new edition is in the library too, the two entries become one with the reads, days read and dates of both.
- When the reader edited the cover, authors or pages, the dialog asks each time whether to keep theirs, and shows what will change.
- **Several editions in one book** (added to F8 on 2026-12-31): one entry with one status and one set of reads, a main edition that is shown everywhere, and others under it. Each has its own formats and language. Reads don't say which edition was read; that goes with the reviews (11.2).

**What was wrong with the user's two books**

- A document with reads was silently left alone when its published book was already in the library. Fixed: they're merged.
- "Kingdom of Ash" (a document) was found and replaced correctly on the local database. "The Turnout" is a shared book there, which nothing could replace before.
- The deployed version most likely has no document replacement at all: it isn't in `origin/main` as last fetched (2026-12-28). To be confirmed with the user.
- The publisher wasn't added to the dedupe key, as the user suggested: documents have none, so they would never match. The dialog shows the publisher instead, and two publishers, ISBNs or languages count as two editions (`books/edition.rules.ts`).

**Outcome (F8)**

- "Editions" on every book's page (`details/Editions.tsx`), with "Add or replace": find by title, ISBN or scan, see only what's different side by side, then keep both or replace. Each edition can be edited (language, formats), made the main one, or removed.
- `BookEdition` has rows only once a book has a second edition or a language set by the reader (`library/edition-list.rules.ts`). `UserBook.bookId` is always the main edition, and `UserBook.formats` the formats of all. A format taken off the book goes from every edition, and a new one goes to the main edition.
- A book is in one entry only, as its main edition or another, so adds, imports, search and the shelf's search all find it by any of its editions.
- `Book.language` (`books/language.rules.ts`) comes from Open Library and Google Books. Books already in the catalog have none until they're looked up again or the reader sets it. An Open Library lookup by ISBN makes one more request for it.
- `ReplacedBook` remembers what was replaced or removed, so importing again adds the format to the entry instead of bringing the old book back.
- **Fixed (2027-01-02, found by the user):** a replaced document came back when it was imported as "Books" instead of "Docs", since only the Docs import looked for it. Both do now. Documents replaced before F8 was deployed weren't remembered, so importing those again still brings them back.
- `TitleSearchField`, `IsbnLookupField` and the two scan buttons moved to `components/common/FormFields/`, since two pages use them.
- Every change was also run on the local database in a transaction that was rolled back.

**To do when deploying:** run the migration `20261231020000_add_book_editions` on Supabase, before the new code goes live.

## F9 — Filter by book length and language

✅ Built (2026-12-31). Not yet checked in a browser. The language section was added by the user on 2026-12-31. Asked by the user on 2026-12-28, for the next round of fixes: Novella, Short, Medium, Large and No pages, in the shelf's filter popup, on every shelf.

1. **The lengths** are those the app has (`enrichment.rules.lengthFromPages`): Novella under 150 pages, Short under 250, Medium up to 500, Large over 500. "No pages" is a book with no page count.
2. **By which pages:** the reader's own page count over the catalog's, as everywhere else. `Book.lengthCategory` can't be used alone: it comes from the catalog's pages, or is the AI's guess when there are none.
3. **Filter:** `lengths` in `ShelfFilters`, `parseShelfFilters`, `shelfHref` and `hasFilters` (`library/shelf-filters.ts`), in the books context and never in the address, as with the year (F1). More than one can be ticked.
4. **Query:** `library.model.userBookWhere`, together with the search, the other filters and the sort.
5. **Tests:** 149, 150, 249, 250, 500 and 501 pages, the reader's own count over the catalog's, no pages, two lengths at once, with another filter, another reader's books, the keyboard and axe.
6. **Done when:** the five together show every book on the shelf, each in one of them.

**Decided by the user (2026-12-31)**

- **Length:** one section with a switch, "Only by page count". Off, a book with no pages is under the length the AI guessed, and under "No pages" too. On, the guesses are left out.
- It's "Long" everywhere, not "Large".
- **Language:** a section of its own in the same popup, matching any edition of a book.
- Books with no language get one from the AI, by title: a one-off run for those already in the catalog, and with the enrichment for new ones. A language already there is never changed, and documents are only sent when their reader asks.

**Outcome (F9)**

- `lengths`, `onlyPages` and `languages` are filters like the others, on every shelf, and "Clear filters" clears them. The page ranges are in `books/length.rules.ts`.
- The popup lists the languages in the reader's library and "No language" (`library/language-filter.rules.ts`). A reader's own language for an edition counts over the catalog's.
- The enrichment asks for a language only when the book has none. When the title doesn't tell, the book is left with none.
- `prisma/backfill-languages.ts` asks for the books already in the catalog, 40 titles in each request. On the local database that's 1,406 books in 36 requests. It hasn't been run.
- No migration. `/privacy` says languages are suggested too.
- On the local library of 1,484 books, the four lengths together show all of them, and 108 with the switch on.

**To do:** run `npx tsx --conditions=react-server prisma/backfill-languages.ts` from `inkwell/`, first with `--dry-run`, on the local database and, when deploying, on Supabase. It makes paid calls to the Claude API. Until then, almost every book is under "No language". Documents that were already enriched keep no language unless their reader sets one.

## F10 — Save the journal's pages as images

✅ Built (2026-12-31). The user tried it on real pages; checked in a browser with invented books. Asked by the user on 2026-12-28, for the next round of fixes: a spread of the notebook can be saved as an image.

1. **Where:** a button on the open notebook, for what is open. Its name says which page it saves.
2. **The image** is the paper and what's on it, without the app around it, the arrows or anything open over it. It's the same size and sharpness from a phone and a laptop.
3. **How:** to be decided when the step starts, with a small trial on the hardest pages: the handwriting, the covers, the stones' and stamps' SVG filters, and the bent and tilted papers. Drawing the page in the browser needs a new dependency, which the user approves; drawing it on the server needs a browser there.
4. **Covers from other sites** can't be drawn into an image unless they come through the app's own address, as `BookCover` does for Open Library and Google. Those that can't show their title instead.
5. **Finished pages:** nothing is caught halfway through an animation.
6. **Privacy:** the image is made for the reader only, and nothing is uploaded. If that changes, `/privacy` says so.
7. **Tests:** each section, a past year, an empty page, covers that can't be loaded, a failed export saying so, the keyboard and axe.
8. **Done when:** every spread can be saved from a phone and a laptop, and looks as it does in the notebook.

**Decided by the user (2026-12-31)**

- Each image is one page, never a spread.
- A dialog shows a miniature of each page. The reader picks the ones to save, with no checkbox shown.
- They're for social media, so there are two shapes: a post (1080 × 1350) and a story (1080 × 1920).
- `modern-screenshot` 4.7.0 draws them in the browser, and Amazon covers may come through the app's image optimizer.

**Outcome (F10)**

- "Save pages as images" is the button beside the links under the notebook (`journal/images/ImagesDialog.tsx`). The open page is drawn first and starts picked, and "Pick all" takes the whole year.
- **A hidden copy of the notebook** (`app/journal-images/[year]`, in a frame of one size) has every page of the year as a notebook with one page shows it, so a phone and a laptop give the same images. It draws each page (`lib/page-image.ts`) and hands it to the dialog, and the miniatures are those images. What a page needs is read by `journal/[year]/read-journal.ts`, which the notebook's own page uses too.
- **Left out:** the page to pick a challenge from, the statistics' own contents, every button that edits something, and the alphabet's switch between covers and titles. Pages are read-only and animations are over (`NotebookPageState` "image").
- **Covers:** the optimizer fetches Amazon's only for these images; the rest of the app still loads them directly. One that can't be read has its title instead.
- The page is drawn as the open notebook looks on a phone, with the cover's border around it and the page before peeking out on the left (asked by the user; `NotebookBoard.tsx`, which the notebook uses too), on the app's dark blue (`lib/share-image.ts`). A phone opens its own sharing sheet; a computer downloads a file for each page, eight at a time, since Chrome drops what's over ten in a moment.
- "Then vs now" now grows with the notebook, in the journal too: on a big page it left a third empty (reported by the user).
- The stones' texture moved to `public/assets/stone.svg`: written in the CSS, it came out black in the images.
- The bands on the "Books by month" spines are one gradient now (`--spine-bands`): with a background for each, the image lost their size and one hid the year's color (reported by the user).
- **Safari** (reported by the user on the phone): it misplaced the shadows of an enlarged page, so the page is laid out at double size instead, and turned them upside down on a canvas, so there it's drawn through a bitmap (`lib/page-shadows.ts` finds out by trying; Chrome doesn't let such a canvas be saved). Each page is drawn again at most 10 times, for pictures Safari leaves out at first.
- The reading tracker's lines each belong to one square now, in the journal too: Safari painted half over those between two.
- Nothing is uploaded or saved on the server.
- The trial drew the graveyard, the reading list and Amazon covers right, in under a second each.
- **The reading list's stars are still made up** until 11.2h, also in its image.

## F11 — One year open at a time in the sidebar

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: when a year's sections are opened in the sidebar's journal, the other years close.

**Now:** each year keeps its own open state (`layout/Sidebar/JournalYear.tsx`), so several can be open at once.

1. **One open year,** kept by the list of years instead of by each of them. Opening a year closes the one that was open; pressing the open one closes it, so none may be open.
2. **Going to another year's notebook,** by a link or a page turn, opens that year and closes the others.
3. **The focus** stays on the year that was pressed, also when a longer list above it closes.
4. **Tests:** opening a second year, closing the open one, moving to another year's notebook, the phone's menu, the keyboard and axe.
5. **Done when:** no more than one year is ever open.

**Outcome (F11)**

- The most recent year is first and the oldest last (asked by the user, 2026-12-31; `notebook.service.listJournals`).
- The open year is kept by `layout/Sidebar/JournalYears.tsx`; `JournalYear.tsx` only shows it.
- Pages turned in the same notebook leave the list as the reader left it, and so does leaving the journal.
- The pressed year stays where it is on the screen when a longer list above it folds (`use-steady-scroll.ts`), measured in Chrome and in Safari's engine.

## F12 — No matrix message on the book of the month

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: the message about the matrix is removed from the book of the month's page.

**Now:** a line on the page (`journal/favorites/YearBook.tsx`) links to the matrix and says "3 pairs left on the matrix", "See the matrix", or "Book of the year:" and its title once there's a winner. Changing a month's book that has choices on the matrix also warns that the matrix starts again for that month (`MonthChoice.tsx`).

1. **Remove** "pairs left on the matrix" and "See the matrix" from the page. The matrix still opens from the sidebar, the contents and by turning the page.
2. **The gold ribbon** on the book of the year stays, so the page still needs the matrix's winner.
3. **Tests:** the page with pairs left, with none left, with a winner, and in a past year.
4. **Done when:** the page no longer asks the reader to go to the matrix.

**Outcome (F12)**, removed by the user:

- The whole line is gone (`YearBook.tsx`), "Book of the year:" and its title too. The gold ribbon alone marks the winner, and a screen reader still hears "the book of the year" on its month.
- The warning when changing a month's book that has choices on the matrix stays.

## F13 — Rows of 10 squares on the mosaic

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: the reading mosaic's page fits either 5 or 10 squares across, in place of 8, so they're easy to count.

**Now:** rows of 8 and 11 of them, so 88 squares a page, at every width (`MOSAIC_COLUMNS` and `MOSAIC_PER_PAGE` in `stats/mosaic.rules.ts`).

1. **The rows:** 5 across and 7 down (35 squares) or 10 across and 14 down (140 squares). Both have almost the shape the page has now, so it's filled the same way.
2. **What follows the number of columns:** the drawing (`mosaic/MosaicPage.tsx`), the arrow keys (`lib/mosaic-key.ts`), how many pages the mosaic takes, the goal's square and the full page's fireworks. With 10 across, a page is full at 140 books instead of 88; with 5, at 35.
3. **If it depends on the screen,** the same address has other books on a phone than on a laptop, so the page count comes from the cookie the series tracker already uses (`notebook.request.ts`), and an address past the last page goes to the last one.
4. **On a phone,** 10 across at 320px makes each square under 30px wide: to be checked against the 24px touch target.
5. **Tests:** none, some, a full page and one more, for each size; the arrow keys at the ends of a row; the goal's square on a second page; 320px, and axe.
6. **Done when:** every row has 5 or 10 squares, and the filled ones are still the year's finished count.

**Outcome (F13)**

- **Rows of 10 on every screen and in saved images,** 14 to a page, so 140 books (`stats/mosaic.rules.ts`). Built first with rows of 5 on a phone, which the user didn't like once seen (2026-12-31), so a book is on the same page everywhere and steps 1 to 3 above don't apply.
- Squares are 24px wide on a 320px phone, the smallest a target may be, 31px at 390px and 38px on a 1280px laptop.
- **What isn't known has a color of its own** (asked by the user, 2026-12-31), a warm grey (`--mosaic-unknown`) in any triangle, and a line in the key: "1–4. Not known". Only a square with no book is blank now.

## F14 — The format's icon on the reading list

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: each line of the reading list shows an icon of the book's format.

1. **The icons** are the app's own (`FORMAT_LABELS` in `lib/formats.tsx`): a phone for an ebook, a book for a physical one, headphones for an audiobook. A book in several formats shows each, and one with none shows nothing.
2. **Which format:** those owned, until the reviews say which was read (11.2b). `reading-list.model.listReadsFinished` has to select them.
3. **Room:** the line is already full at 320px, with the author cut short before the stars. The icons never shrink; the author does.
4. **Read out** as words ("Ebook") in the line's link, since an icon alone says nothing.
5. **Tests:** each format, all three on one line at 320px with a long author, none, and axe.
6. **Done when:** the format can be told at a glance on a phone, with every line still the same height.

**Outcome (F14)**

- The icons are above the stars, small and in the line's top right corner (placed by the user), on the title's line, so it's the title that gives them room, not the author.
- They're the formats owned now, always in the same order, and said in words after the title.

## F15 — No message on an empty matrix

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: the message under a matrix with nothing to compare is removed.

**Now:** with fewer than two months picked, `journal/matrix/MatrixPage.tsx` says "Pick the books of two months first", with a link to the book of the month.

1. **Remove** the message and its link. The empty squares stay, and the book of the month still opens from the sidebar, the contents and by turning the page.
2. **"0 of 3 chosen"** stays: it's for a matrix that can be filled.
3. **A past year** only has rows for months with a finished book, so one with none would be a blank page (question 23).
4. **Tests:** no month picked, one picked, two picked, a past year with no books, and axe.
5. **Done when:** an empty matrix has only its squares.

**Outcome (F15)**

- **The matrix is in no year's notebook until two of its months have a book of the month** (asked by the user, 2026-12-31), as in past years already: not in the sidebar, the contents or the pages turned, and its address goes to the contents (`notebook.rules.hiddenSections`). So an empty matrix is never seen, and its message and link are gone.
- Picking the second book adds it at once, and it goes away again if a pick stops counting.

## F16 — Close the notebook in one click

✅ Built (2026-12-31). Asked by the user on 2026-12-29, for the next round of fixes: from any page, one click closes the notebook, back to its cover.

**Now:** the cover is `/journal/<year>`, reached from the contents by turning back, or from the sidebar once the year is opened there. Nothing on a page goes straight to it.

1. **"Close notebook"** on every page but the cover, on a phone and a laptop: a link to the cover, so it also works in a new tab and before the page has loaded its scripts.
2. **The turn:** the cover closes over the pages in a single turn from any page, never page by page (`hooks/use-page-turn.ts`, `Leaf.tsx`), and at once with reduced motion.
3. **Back** in the browser opens the notebook again where it was.
4. **The focus** goes where it does after any turn, and the page's title is read out.
5. **Tests:** from the contents, a page in the middle and the last one, in a past year, in the middle of another turn, Back, the keyboard, 320px, reduced motion and axe.
6. **Done when:** any page is one click away from the closed notebook.

**Outcome (F16)**

- **An X above the notebook, at its top right** (chosen by the user from mocks, over a button by the arrows, a ribbon and the cover's edge or corner), on every page but the cover: `journal/CloseNotebook.tsx`, a link to the cover. It moves the notebook down about 30px, and keeps its place on the cover so nothing jumps.
- **The cover shuts in one turn from any page**, with the turning there already was. The cover's message is now read on every page (`read-journal.ts`), so it starts at once.
- `e2e/journal.spec.ts` closes last year's notebook and goes back; not run yet.
- **The button to save images is above the notebook too**, at its top left, across from the X (asked by the user, 2026-12-31, who first tried it inside the page).

## F17 — Books by month: bars as long as their covers

✅ Built (2026-12-31), as in Fable's chart rather than as planned below. Asked by the user on 2026-12-29, for the next round of fixes: in the dashboard's "Books finished by month", a bar grows by its covers, so 12 books in November end exactly 2 covers ahead of 10 in December.

**Now:** the bar and its covers are measured apart (`dashboard/BooksByMonth/MonthBar.tsx`). The bar is a share of the row, by its number of books. The covers inside are pushed to its right end, at most 14px from one to the next, and closer together when they don't fit, by a different amount in each month. So the covers of two months don't line up, and a bar can be much longer than its covers.

1. **One step for the whole chart:** each cover starts the same distance after the one before, in every month. It's the widest that lets the fullest month fit its row, up to a limit.
2. **Covers start at the left,** so the third book of every month is in the same place.
3. **The bar ends at its last cover.** Each book more makes it one step longer, and nothing else does.
4. **No JavaScript to measure it:** the step comes from the row's width and the fullest month, in CSS.
5. **Many books in a month** make the step small, but never hide a book: to be checked with 30 in one month at 320px.
6. **Tests:** 12 and 10 books being 2 steps apart, a month with one book, months with the same number being the same length, a full month at 320px, and axe. Checked in Chromium by measuring the covers.
7. **Done when:** the covers of all the months line up in columns, and counting them gives the difference between two bars.

**Outcome (F17)**

- **As Fable's chart** (asked by the user with a picture, 2026-12-31, instead of points 1 to 3): a bar's length is its number of books, and its covers are at its right end, the same distance apart in every month. The rest of the bar is plain.
- **The fullest month still reaches the edge** (asked by the user), in a year with 5 books or more in a month. Below that a full bar is still 5 books, as before.
- **The distance is 1rem**, or less where the fullest month wouldn't fit, in CSS from the track's width (`MonthBar.tsx`, `stepOf`). A bar too short for its covers grows to hold them, which only happens in small months of a very full year or on a narrow phone.
- Measured in Chromium at 1000, 375 and 320px, with up to 30 books in a month, and seen in Safari's engine at 375px.

## F18 — The extension's guide in the settings

✅ Built (2026-12-31). Asked by the user on 2026-12-31. **Started by the user:** the change to `settings/Tokens.tsx` was in the git stash "settings token page". The step starts by applying it (with the user's OK) and builds on it.

**In the stash:** the dashboard's `ExtensionGuide` above the token form, in place of the sentence about the extension.

1. **Left to fit the guide to this page:** its X hides the dashboard's guide, not this one; "Create a token" links to the page it's on; and it needs the store address (`extensionStoreUrl`), as on the dashboard, or it always says to load the extension unpacked.
2. **On the dashboard** the guide stays as it is, with its X and the link in the settings that brings it back.
3. **Tests:** `Tokens.test.tsx` expects no list when there are no tokens, but the guide's steps are one, and its mock has no `hideExtensionGuide`. Also the guide with and without a store address, its headings' order, and axe.
4. **Done when:** the extension can be installed and connected from the settings alone, also after hiding the dashboard's guide.

**Outcome (F18)**

- The user applied the stash. The guide is always in the settings, **with no X** (asked by the user), whether or not the dashboard's is hidden. The dashboard's keeps its X.
- **The link that brought the dashboard's guide back is gone** (asked by the user, 2026-12-31, instead of point 2), and the toast says the guide is still in the settings.
- There, "Create a token" isn't a link but points to the form below, the store address is used once there is one, and its title is an h3, under "API tokens".
- `ExtensionGuide.tsx` moved to `components/common/`, being on two pages (`isInSettings`).
- The tab is still called "Extension tokens" (question 27).

## F19 — Merge two books by hand

✅ Built on 2026-12-31. Asked by the user the same day: two entries of the same book, such as one in each language, can be made into one that keeps what was recorded on both.

**Now:** only a personal document is merged into a published book, and only when it has no reads (`library.service.replaceDocument`, 8.3b). The dedupe key uses the title, so a translation is never matched.

1. **Where:** "Merge with another book" on the book's page, then choosing the other from the library with the search the dialogs share (`BookSearch.tsx`).
2. **Before saving,** both side by side, the reader choosing which one stays, and a summary of the result. It can't be undone, so it asks first.
3. **What the result keeps from both:** formats, reads with their dates, progress and days read, the earlier acquired date, and through the reads their books of the month, matrix choices, bingo squares and epitaphs. Series squares move too, one being freed when both are in the same series.
4. **What can only be one:** status, cover, title, pages, audiobook length, genre, trope and tags (question 29).
5. **How:** in one transaction, with both entries locked (`lockUserBook`), and `recordTbrChanges` for both. A shared `Book` is never changed or deleted; the reader's own private one goes once nothing uses it.
6. **Importing from Amazon again** must not bring the merged one back: the same need as F8 (its item 5), so one solution for both, which probably needs a migration.
7. **Shared with F8 (built 2026-12-31):** the merge itself is there (`editions.service.addEdition`, which takes in the entry the reader has for the other book and keeps both editions). What's left is choosing the other book from the library, for books no provider has.
8. **Tests:** reads on both, on one and on none; two reads still going; different statuses; the same series; both on one challenge card; the TBR count before and after; another reader's book refused; a failure halfway changing nothing; the keyboard and axe.
9. **Done when:** two languages of a book are one entry, with every read and day of both, and importing again adds nothing.

**Outcome (F19)**

- "Merge with another book" by "Editions" on every book's page: choose the other from the library, then see both side by side, pick the main edition and each detail they don't agree on (cover, authors, pages, audiobook length, genre, trope, tags), and confirm (`details/MergeDialog.tsx`, `MergeChoiceFields.tsx`). A detail follows the main edition until it's picked, and one only a single book has is kept without asking.
- `library/merge.service.ts` (`previewMerge`, `mergeBooks`), `merge.controller.ts` and `merge-choice.rules.ts` (pure), on F8's merge (`editions.service.mergeInto`). The entry whose page it's on stays, with both books as its editions, so an import finds either and adds nothing.
- The list is worked out as F8 does, and two reads still going become one, with the earlier start and the days of both.
- The reader's own private document stays as an edition instead of going (item 5): it's what an import matches.
- `readerTopicFields` moved to `library/reader-topics.service.ts`, since two services use it.
- Tried on the local database in a transaction that was rolled back, with series, bingo squares, a book of the month, a matrix choice and an epitaph. No migration.

## F20 — 12 random tropes on a trope card

❌ Cancelled by the user on 2026-12-31, before anything was built: cards keep the genre's tropes most common in the TBR. Asked by the user on 2026-12-31: a genre with more than 12 tropes gives 12 at random.

**Now:** a card already has 12, but they are the genre's most common in the reader's TBR, and chance only decides between equals (`challenge.rules.cardTropes`, 11g3). So the same genre gives nearly the same card each time.

1. **Build:** `cardTropes` picks any 12 of the genre's tropes with `pickSome`, without looking at the TBR.
2. **The menu's "8/12"** says how many a TBR book would fill, which can't be known before a random draw (question 32).
3. **Cards already started** keep their tropes.
4. **Tests:** a genre with exactly 12, one with more, no trope twice, two draws being different, and the menu.
5. **Done when:** removing a card and starting it again gives other tropes.

## F21 to F26 — New challenges (without F24)

⏳ Not started. Asked by the user on 2026-12-31. One step each, in this order.

**Applies to all five:**

- **Built on 11g:** a new `ChallengeKind`, its rule in `FITS` (`challenge.rules.ts`), its name in `lib/challenge-kinds.ts`, and its page in `journal/challenges/`. Squares fill by themselves from the year's finished reads, a book once per card, with the shared popup, suggestions, "Remove challenge" and fireworks.
- **Each adds a kind to the enum,** so each needs a migration. New kinds go last, since the enum's order is the order of the pages.
- **Its look** is chosen by the user from examples when the step starts.
- **Tests:** what fits and what doesn't, a card with none and with all filled, a reread, a past year, 320px, the keyboard and axe.

### F21 — Author challenge

- **First idea:** a card of authors, each square filled by a book of theirs.
- **Needs** the authors' names in `ChallengeBook`, which only has how many there are, with the reader's own over the catalog's, compared without accents or case.
- **Done when:** finishing a book by an author on the card fills their square.

✅ Built on 2026-12-31. **Answered by the user:** the authors are new to the reader, drawn from the TBR, leaving out any with a book in Reading, Finished or DNF; 10 on a card, as name tags chosen from four looks; seen and shuffled before starting; one card a year.

**Outcome (F21)**

- `ChallengeKind.AUTHORS`, `challenge.rules.ts` (`newAuthors`, `isAuthorCard`), `challenge.service.dealAuthors`, and `journal/challenges/authors/`. A finished book by an author fills their tag, an author's name compared without accents, case or order.
- An author with a book back in the TBR to be reread isn't new either. The server checks the authors again on starting.
- A TBR with fewer than 10 new authors can't start one, and says so.
- The bingo's start dialog is now shared (`challenges/StartCardDialog.tsx`).
- `ChallengeBook.authors` has the names instead of how many.
- The browser tests only check that it's offered: their reader has too few authors to start one.

**To do when deploying:** run the migration `20261231030000_add_author_challenge` on Supabase, before the new code goes live.

### F22 — Genre challenge

- **First idea:** a square for each genre on the curated list, filled by a book whose shown genre it is. One card, unlike the trope challenge, which is one for each genre.
- **Done when:** a year's card shows which genres were read and which are left.

✅ Built on 2026-12-31. **Answered by the user:** 12 genres drawn from those a TBR book has, not the whole list, seen and shuffled before starting; passport stamps, chosen from four looks; one card a year.

**Outcome (F22)**

- `ChallengeKind.GENRES`, `challenge.rules.genresOf`, `challenge.service.dealGenres` and `journal/challenges/genres/`. A stamp has the day its book was finished (`ChallengeRead.ended`).
- How-To, Nonfiction and Textbook are never on a card (asked by the user); they stay in the app's genres.
- A TBR with books of fewer than 12 of the other genres can't start one, and says so.
- Shared with the author challenge: `challenges/SquaresCard.tsx` (the squares, popup and fireworks), `StartNames.tsx`, and `isDrawnCard`.
- The browser tests only check that it's offered: their reader has too few genres to start one.

**To do when deploying:** run the migration `20261231040000_add_genre_challenge` on Supabase, before the new code goes live.

### F23 — A book from every decade

⏸️ **Deferred by the user on 2026-12-31 until 11.2e is built.** In the local library, 1,459 of 1,477 TBR books and 110 of 159 finished ones have no year.

- **The card:** 14 squares, one for each decade from the 1900s to the 2020s and one for "Before 1900" (answered by the user), each filled by a book first published in it. Its look is still to be chosen.
- **Needs the year first published,** which comes with 11.2e: `publishedYear` is often the edition's, so a classic in a new edition would count as recent, and most imported books have none.
- **A book with no year** fits no square, and the page says how many there are, with a way to add it.
- **Done when:** a classic in a new edition fills its own decade.

### F25 — Previous book challenge

⏸️ **Deferred by the user on 2026-12-31 until 11.2 is done,** so its prompts can include the star rating and the year first published.

**Answered by the user on 2026-12-31,** with a page of a paper journal as the example:

- **A winding path of 12 book frames** joined by arrows, each with its prompt under it, in rows of three that turn at each end. The first says "Start" and is a book of choice; each other compares its book with the one in the frame before.
- **Filling, in order:** the reader picks the first book from the year's finished ones. Each next frame takes the next book finished that fits, and books that don't fit are skipped.
- **Prompts:** only what Inkwell can check, drawn from a longer list, seen and shuffled before starting. From the example: starts with the last letter of its title, author with the same first letter, same genre, same author, as many words in the title, title with the same first letter, a similar title (a word in common), same star rating, same year published. Others Inkwell can check: same trope, a shared tag, same length, another genre.
- **Not checkable, left out:** the author's country, the cover's color, the price, the setting.
- **One a year.**

**To build it:**

- `FITS` looks at one book at a time, and this needs the one before, so its filling is its own rule beside `fillSquares`.
- **Needs** the order the reads ended in. One with only a month or a year known has no sure place in it: to be asked when the step starts.
- **Done when:** each frame's book fits its prompt against the book before it, and a book that doesn't fit leaves the path as it was.

### F26 — Custom challenge

- **First idea:** the reader names a challenge and writes its squares, so there can be several a year.
- **What Inkwell can't check** can't fill by itself: free text is filled by the reader choosing a finished book (`ChallengeSquare.readId`, as in the bingo's "Change book").
- **Text** is the reader's own: limited in length and number, shown as plain text, never sent to the AI.
- **Then** `/privacy` lists it.
- **Done when:** a challenge from outside the app can be copied into the notebook and followed there.

✅ Built on 2026-12-31. **Answered by the user:** only the reader's own text, a checklist (chosen from three looks), at most 12 prompts, and once started only the books can change, not the name or the prompts.

**Outcome (F26)**

- `ChallengeKind.CUSTOM` and `Challenge.name`; `custom.rules.ts` (the limits, and a prompt on each line), `challenge.schema.parseCustom`, `challenge.service.startCustom` and `journal/challenges/custom/`. The prompts are typed or pasted into one field, one on each line.
- **Written in two steps** (asked by the user the same day): the name and a format, picked by a miniature of each (`FormatMiniature.tsx`), then the prompts. The formats are the checklist and the cards of the other challenges, all but the alphabet, whose squares only have room for a letter (`ChallengeFormat`, `lib/custom-formats.ts`, `custom/CustomCard.tsx`).
- **Limits** (`CUSTOM_LIMITS`): a name of 40 characters, and for each format as many prompts and letters as it has room for: checklist 12 of 60, photos 12 of 36, passport stamps 12 of 24, name tags 10 of 40, and bingo exactly 24 of 24, since a line with a blank square could never be made. The field can't be resized and takes no more lines than the format does (`limitLines`).
- **One at a time,** as the bingo (asked by the user): another only once the year's are full, and at most 10 a year.
- The reader chooses each book from the year's finished ones, changes it as often as they like, or takes it out. A book is once on a card, but can be on other challenges too.
- `ChangeBook.tsx` moved from `bingo/` to `challenges/`, now shared, with `isFree` for a custom one. A bingo's square still changes only once.
- `/privacy` says that the challenges a reader writes are stored. They're never sent to the AI.
- The browser tests only check that it's offered.

**To do when deploying:** run the migrations `20261231050000_add_custom_challenge` and `20261231060000_add_challenge_format` on Supabase, before the new code goes live.

## F24 — Bookopoly

A game, not a challenge, so it's done after them (the user, 2026-12-31).

- **First idea:** a board like Monopoly's, whose spaces are reading prompts in color groups. The reader rolls the dice, moves, and reads a book that fits the space.
- **Unlike the challenges,** it has turns, so the place on the board and each roll have to be stored, and a space is only filled once landed on. The prompts can be the bingo's (`PROMPTS`), and the dice the Librarian's.
- **The name and look** are its own, never Monopoly's board, logo or characters.
- **On a phone,** a board of 40 spaces doesn't fit 320px: fewer spaces, or a path to scroll.
- **Large:** split into the rules, the board and the playing when it starts.
- **Done when:** a game can be played from the first roll to the end, and goes on where it was after a reload.

## F27 — Publisher tracker in the journal

✅ Built on 2026-12-31. Asked by the user on 2026-12-31: a page of the notebook with the publishers of the year's books.

1. **First idea:** the year's finished reads by publisher, most read first, with their covers. A new section in `JOURNAL_SECTIONS` (`lib/journal-pages.ts`), in the contents and the sidebar.
2. **Many books have no publisher:** `Book.publisher` is only filled by an ISBN or search add since 8.2c, never by an Amazon import. So the step also looks up those missing, a few at a time, filling blanks only, or most books would be under "No publisher".
3. **The same publisher under several names** ("Penguin", "Penguin Books Ltd") is joined by a pure rule. Imprints stay apart.
4. **A publisher typed by the reader** doesn't exist: it's catalog only (8.2c). For books no provider knows, that would need a field in `AddBookForm` and a migration.
5. **Tests:** names joined and kept apart, none known, a reread, another reader's private book, a past year, more than a page, 320px and axe.
6. **Done when:** every book finished in the year is under a publisher, or counted as having none.

**Decided by the user (2026-12-31):** the books finished in the year; squares to fill, as in the series tracker (later changed to a card catalogue); missing publishers looked up by ISBN, then by exact title and author; and a publisher the reader can type, kept only for them.

**Outcome:**

- **The page** (`journal/publishers/`, `src/server/publishers/`) is before the mosaic, with the other trackers. It's a card catalogue of 18 drawers, each with a publisher and its number of books, most read first. It went from squares to bars, and the user picked the drawers from six looks. It's always one page: with more publishers, the last drawer says "Other" and how many there are, and on hover or a tap lists them with their books. The books with no publisher have a drawer of their own, after the rest. Hovering or tapping any drawer says its whole name. A reread counts again, as in the reading list.
- **Spellings are joined** by `books/publisher.rules.ts` ("Penguin", "Penguin Books Ltd"), without what says the kind of company or the country. Imprints with a name of their own stay apart.
- **An author's name is never the publisher** (asked by the user), as providers have for books published by their authors: `isAuthorsName` in `books/publisher.rules.ts` skips it in the lookup and wherever a publisher is shown, unless the reader typed it.
- **The lookup** (`books/publisher.service.ts`) is part of the daily job (`api/cron/enrichment`): 40 finished books a day, never documents, preferring a real publisher to a reprint's (LibriVox, "Independently Published"), and one not found is tried again after 30 days. `prisma/backfill-publishers.ts` does them all at once.
- **One found by title is only likely,** so it's in `Book.guessedPublisher`, not in `Book.publisher`, which tells editions from each other.
- **The reader's own** is `UserBook.publisher`, a field of `AddBookForm`, and goes with their cover, authors and pages when an edition changes. Merging two books keeps the one of the main edition.
- **Every page is as tall as the others** (asked by the user): the contents and the list of challenges share their page's height among their lines, and the alphabet challenge has less space under it.
- **A year has as many challenges as its page has lines** (asked by the user): 18 on the smallest notebook (`challenges/challenge-lines.rules.ts`), so 12 trope, bingo and custom challenges together, as each kind has a line of its own.
- **To do when deploying:** run the migration `20261231070000_add_publishers` on Supabase, then `prisma/backfill-publishers.ts`.

## F28 — Edit a percentage already saved

⏸️ On hold, by the user on 2026-12-31. Nothing is built. Asked by the user on 2026-12-31.

**Now:** a wrong position can only be corrected by saving a new one on top, for today. On an earlier day it can't be changed: the streak log only adds or takes off the whole day.

1. **Build:** in the streak log's day, each book logged shows where it was that day, and the reader can change it, by any of the ways the book is tracked (`TrackProgress.tsx`'s fields).
2. **Data:** the day's last `ReadingSession` is the one that counts, so it's changed, and the others of that day go. Nothing new is stored, and no migration.
3. **Limits:** 0 to 100, not under the day before nor over the day after in the same read, saying which day is in the way. 100% on a day doesn't finish the book.
4. **What follows by itself,** since it's computed: that day's amount and the next one's, the daily goal, the calendar and the reading tracker.
5. **Tests:** the first and last day of a read, a day with two updates, a reread, a finished book, both limits, another reader's day refused, the keyboard and axe.
6. **Done when:** a wrong percentage on an earlier day can be corrected, and both days' amounts are right after it.

## F29 — Booktris

✅ Built on 2026-12-31. Asked by the user on 2026-12-31: Tetris made of books.

**Decided by the user (2026-12-31), over the points below:**

- **Where:** a page of the notebook, right before the reading challenges.
- **It builds itself:** each book finished in the year drops in where it fits best.
- **Shape and color** both go by the book's genre, the colors as on the mosaic.
- **Full rows clear,** as in Tetris, and are counted, so it's always one page.

1. **First idea:** a page of the notebook where each book finished in the year is a piece that has fallen into place, its shape by the book's length and its color by genre, as on the mosaic. Finishing a book drops the next piece.
2. **The same books always give the same board:** it's computed from the reads in the order they ended (a pure rule), and nothing is stored.
3. **Books with no pages** use the length category, and with neither, one set shape.
4. **The name and look** are its own, never Tetris's logo.
5. **Screen readers** get a list of the books. Nothing falls with reduced motion.
6. **Tests:** none, one, a full row, more than a page holds, a reread, a book removed from the middle, 320px and axe.
7. **Done when:** the year's books can be seen stacked, and a new one falls the first time the page is opened after it.

**Changed by the user once they saw it (2026-12-31):** no row clears, since the fun is finishing the whole stack. A finished stack has fireworks each time the page opens, until another book is read: then the board is cleared and starts again. And it's stacked with no gaps. This replaces "Full rows clear" above.

**Outcome:**

- **As in the picture the user sent,** a paper one: each genre's piece on the left and a tall board on the right. The title is like the other pages', not the picture's blocks (asked by the user).
- **Eight pieces,** the picture's: one for each of the mosaic's first seven genres, in the mosaic's colors, and the last for any other genre or none. They're in another order than the picture's: the genres read the most get the pieces that stack best.
- **12 columns, not the picture's 13,** by 30 rows: with an odd number, a year of mostly one genre couldn't fill its rows.
- **No gaps** (`stats/booktris.rules.ts`): the 16 best ways of stacking the books so far are kept, and a piece can slide in under another. So a new book can move some of the pieces before it. Only a year of almost nothing but the seventh genre would have gaps, since its piece can't fill a corner. The reads are the mosaic's, so nothing is stored and there's no migration.
- **A stack is done** when a piece of some genre has no room left, at about 84 books, so its top row can have blanks.
- **The page** (`journal/booktris/`, `lib/booktris-board.ts`): "Stacks finished" under the board, or "Stack 1 finished!", and a piece says its book and genre on hover or a tap. The pieces are one stop for the keyboard, moved through with the arrows.
- **The last piece falls each time the page opens,** not only the first time, which would have to be remembered. With reduced motion it's still, with no fireworks.
- **A finished stack** pops up piece by piece instead, then the board and the key fade behind the fireworks, as on the mosaic (asked by the user, 2026-12-31).

## F30 — The books on each card of the reading list

✅ Built (2026-12-31). Asked by the user on 2026-12-31: each card says which books are on it, not only the year's total.

**Now:** every card has the year's total in its corner ("71 books", `reading-list/ReadingList.tsx`).

1. **Build:** "1–8 of 71" in that corner, from the card's number and `READS_PER_CARD`, in a pure rule in `reading-list.rules.ts`. Read out as "Books 1 to 8 of 71".
2. **The last card** says what it has: "65–71 of 71", and "71 of 71" with one book. A year with none keeps "0 books".
3. **Tests:** none, one, exactly 8, 9, 71, a past year, 320px beside "Card no. 9", and axe.
4. **Done when:** the number on a card is always the lines it has.

**Outcome (F30)**

- "1–8 of 71" (`reading-list.rules.cardBooks`), and "9 of 9" with one book on the card.

## F31 — Portuguese titles in the challenges

✅ Built on 2026-12-31. Asked by the user on 2026-12-31: the challenges match Portuguese titles as they do English ones, the bingo above all.

**Now:** everything read from a title is in English. So "O Amor nos Tempos do Cólera" isn't "Love in the title", and is under O in the alphabet instead of A.

1. **The bingo's words** (`bingo.rules.ts`): `NUMBERS`, `COLORS`, `LOVE`, `DEATH` and `NIGHT` get their Portuguese words, with their genders and plurals ("vermelho, vermelha, vermelhos, vermelhas"). They're compared without accents, so "coração" and "coracao" are the same.
2. **Left out,** as they'd match too much: "um" and "uma" as a number, since they're also "a", and "segunda", also Monday.
3. **"Starts with “The”":** question 47.
4. **The alphabet** (`challenge.rules.titleLetter`): skips "O", "Os", "As", "Um" and "Uma" too, as it does "The" ("A" is already skipped). No book's language is stored, so "As I Lay Dying" and "O Pioneers!" need an answer (question 48).
5. **Not titles, but the same problem:** the other prompts go by genre, trope and tags. A tag in Portuguese ("natal", "bruxas") fits none, whether the reader wrote it or the AI did, which isn't told what language to use (`enrichment.rules.ts`). So the prompts' tags get the common Portuguese ones too.
6. **Only for the challenges:** the dedupe key and the search keep their own rules, since changing those would touch books already saved.
7. **Cards already started change,** since squares fill by themselves: a Portuguese book can fill an empty square, or move to another. Books the reader chose stay. No migration.
8. **Tests:** each word list with accents, genders and plurals; a word inside another ("amora") not matching; each article; a title that is only an article; English titles as they were; and a card already started.
9. **Done when:** a finished Portuguese book fills the same squares its English edition would, by its title's words and its first letter.

**Decided by the user (2026-12-31):** "Starts with “The”" also takes "O", "Os" and "As" but not "A" (question 47), the alphabet skips articles in every title (question 48), and the number prompt knows every number in English too, not only up to thirteen.

**Outcome:**

- **What's read from a title** is in `challenges/title-words.rules.ts`, in both languages: the number, color, love, death and night prompts, "Starts with “The”", and the alphabet's letter. The other challenges don't read titles.
- **Numbers** are a few patterns, not a list of each: number words are made of parts ("forty-two" is two words). No library was needed. Also left out, as they're other words more often: "quarto", "quarta", "quinta" and "sexta".
- **"Rosa"** isn't a color, being the flower and a name too.
- **Portuguese tags** (`challenges/portuguese-tags.rules.ts`) are put into the English ones the prompts ask for, so the prompts didn't change. They're few: the AI writes nearly all of its own in English.
- **Known:** an English title such as "As I Lay Dying" counts for I, and fits "Starts with “The”".

## F33 — Author tracker in the journal

✅ Built on 2026-12-31. Asked by the user on 2026-12-31: an author tracker that looks just like the publisher tracker, right before it.

1. **Same look:** the card catalogue of F27, always one page of 18 drawers, most books first. `Drawer` and the cabinet in `journal/publishers/` become shared by both, and so does `fillDrawers`. Hovering or tapping a drawer says the author's whole name and how many books.
2. **Who has a drawer:** an author with more than two books (3 or more) in the reader's shelves. Unlike the publishers, it isn't about the books finished in the year.
3. **The last drawer** says "Other" and how many authors it has, and on hover or a tap lists them with their books, most first. It has everyone with one or two books, and those with more when the drawers run out. That can be hundreds of names, so its list scrolls, and only its first part may need loading with the page.
4. **Counting:** each `UserBook` once, however many editions or reads it has, with the reader's own authors before the catalog's. A book by two authors counts for both. Spellings of a name are joined with `normalizeAuthorName`, as in the author challenge. Books with no author, or "Unknown", are left out.
5. **Where:** a new section in `JOURNAL_SECTIONS` right before `publishers`, so also in the contents, the sidebar and the saved images. With one more page before it, the mosaic's key and squares face each other again when the series take 1 or 3 pages.
6. **Data:** computed, nothing stored, no migration. Every query is by `userId`.
7. **Tests:** two books and three, more authors than drawers, no author with three, an empty library, co-authors, spellings, the reader's own authors, several editions, another reader's books, a very long list, the page's height on a phone and a laptop, the keyboard and axe.
8. **Done when:** every author with more than two books has a drawer while there's room, everyone else is in "Other", and the page is as tall as the rest.

**Outcome:**

- **Changed by the user once built (2026-12-31), over points 2 to 4 above:** it works like the publishers. Only the authors of the books finished in the notebook's year are there, most read first, a reread counted again. There's no "more than two books" rule: "Other" has only those with no room. Past years have it too.
- **Opening a drawer lists its books** (asked by the user), each with its small cover and a link to its page, as the dashboard's popups do (`common/BookLinks.tsx`): those finished in the year and, for an author, those on the TBR as it is now, in a section of their own. The publishers' last drawer lists them under each name; the authors' has only each name and its number, and opens the Owned shelf searched by that author (`authors/AuthorLink.tsx`). Books in no format aren't on it.
- `src/server/authors/` groups them. The cabinet is shared, in `journal/cabinet/`, and which have a drawer of their own is in `lib/drawers.ts`.

## F34 — The year's records look wrong as an image

✅ Built (2027-01-01), not yet checked in a saved image. Asked by the user on 2027-01-01: the image of "The year's records" (F10) looks weird.

1. **Find the cause** by saving the page in Chrome and Safari, with every record and with only a few. One suspect, from the code and not confirmed: the notes stop growing at 8.5rem (`statistics/RecordNotes.tsx`), while the image's page is bigger, which leaves space under them. "Then vs now" had that problem in F10.
2. **Fix it where it is:** in the page if the journal has it too at that size, or in the drawing (`lib/page-image.ts`) if only the image does.
3. **Done when** the image looks as the page does in the notebook, as a post and as a story, in both browsers.

**Outcome (F34)**

- **The cause:** the image's page is bigger than a phone's, but the notes stopped growing at 8.5rem and their covers and text stayed a phone's size. It wasn't the drawing.
- The four rows always fill the page now, and the covers and text grow with it (`--page-extra`, in `statistics/RecordNotes.tsx`). In the journal too, on a big notebook; the smallest ones look as they did.
- Checked by drawing the page on its own in Chromium, with invented books, at the image's size, a phone's and a laptop's. **Still to check by the user:** a saved image, in Chrome and Safari.

## F35 — The reader's timezone everywhere

✅ Built (2027-01-01), not yet checked in a browser. Asked by the user on 2027-01-01: wherever there's a timestamp, use the person's timezone. The browser's timezone is theirs (question 59).

**Now:** `User.timeZone` is saved, but only the TBR's recording uses it (`tbr.rules.dayIn`). The rest goes by UTC on the server (the current year and month, open years and goals, day limits, the "then vs now" cut) or by the browser's own timezone (`useToday`, `localToday`). Near midnight, and at New Year, these can disagree.

1. **One place for today:** `dayIn` moves out of the TBR to a shared rules file, with a helper that gives the signed-in reader's calendar day. UTC stays the fallback for a reader with no timezone.
2. **The server:** each `now = new Date()` that stands for a calendar day, month or year gets the reader's day instead: goals, notebook, statistics, dashboard, graveyard, matrix, challenges, progress and read dates, birthday and import limits.
3. **The browser:** `useToday`, `localToday`, `todayValues` and the date pickers' limits keep using the browser's timezone, and the saved one follows it. The server then renders the right day from the start.
4. **Moments shown as a date,** such as when an extension token was made or last used, are shown in the reader's timezone. So are a book's added dates when they're counted by month or year (`addedAt` in `books-added.rules.ts`, and in the TBR's history).
5. **Not changed:** how moments are stored (UTC), and calendar dates (reads, progress, goals, birthdays), which have no timezone and must never be shifted. Nor rate limits, tokens' checks and the daily jobs, which aren't about the reader's day.
6. **Tests:** readers ahead of and behind UTC, on both sides of midnight and of New Year, the clocks changing, and no timezone saved.
7. **Done when** nothing that stands for the reader's day is worked out in UTC.

**Outcome (F35)**

- **`User.timeZone` always follows the browser** (`hooks/use-save-time-zone.ts` → `auth.controller.saveTimeZone`, in `BooksContext`), and the page is drawn again when it changes. No migration. Until the first page after a trip has loaded, the server still uses the timezone before it.
- **In Settings → Profile** the timezone is shown and can't be edited (`TimeZoneField.tsx` is gone; asked on 2027-01-01). One chosen by hand before is replaced by the browser's.
- **The reader's day** is in `auth/reader-day.rules.ts` (`dayIn`, `daysIn`, `readerDay(user)`), and `auth/reader-day.service.ts` (`getReaderDay(userId)`) for services with only an id. It's held as UTC midnight, so the rules that count days, months and years didn't change. Those that need today no longer default to the server's clock, so the compiler finds a place that forgets it.
- **The client** gets the saved timezone from `contexts/TimeZoneContext.tsx` for its first render (`useToday`).
- **Left with the server's clock:** the limits on read dates and acquired dates, typed in the form or imported, which already allow a day's margin.
- Days already recorded in the TBR stay as they are (question 60).
- `/privacy` says the timezone is taken from the browser each time it changes.

## F36 — Challenges on the dashboard

✅ Built (2027-01-01), not yet checked in the running app. Asked by the user on 2027-01-01.

1. **A new section, "Reading challenges",** with a tab for each challenge of the year shown that has empty squares: a progress circle, the covers of its books so far, what's left to fill, and a link to its page in the journal (version B of two, picked by the user). With none, the section is left out.
2. **The data** is `challenge.service.getChallenges`, so the numbers are always the journal's.
3. **Like the others:** it follows the dashboard's year, can be hidden in Settings → Dashboard (`dashboard/sections.rules.ts`), streams in, and has a place in `lib/dashboard-layout.ts` that leaves no gap.
4. **Tests:** no challenges, one, as many as a year can have, a full one, a past year, the section hidden, 320px and axe.

**Outcome (F36)**

- **The section** is `dashboard/Challenges/`, with what it shows in `challenges/open-challenges.rules.ts` (`challenge.service.getOpenChallenges`). The circle is the goals' (`dashboard/Ring.tsx`, taken out of `GoalProgress.tsx`). A cover's tooltip has its title and square; the empty squares that fit on one line, or two on a phone, are named (asked by the user; `hooks/use-fitting-items.ts`), then "and N more".
- **Right under the books being read and the goals,** in a row of its own (asked by the user on 2027-01-01; it was last at first). A year with no challenge started has no place for it (`dashboard.service.getYearSections`), so nothing moves as it loads. Only when all of a year's are full does its skeleton go.
- **Suggestions** (asked by the user on 2027-01-01): pointing at an empty square's bubble, or pressing it, opens the journal's popup with books of the TBR (`common/SquareInfo.tsx` and `common/Suggestions.tsx`, moved there from the journal; what's said when nothing fits is in `lib/challenge-squares.ts`). Not in a past year or for a custom challenge, which have none in the journal. Adding a finished book is still only on the bingo's page.
- **On a phone** (asked by the user on 2027-01-01): the tabs are on one line that's swiped, and so are the covers, beside a smaller circle, with a fade where there's more (`fade-ends` in `globals.css`).
- **The link to the journal** is in the section's corner, like "See all", and opens the challenge of the tab shown.
- **Settings:** a switch for the section and, under it, one for each kind of challenge, so "Trope" covers every trope challenge. They're stored in `User.hiddenSections` as `challenge:<KIND>`, with no migration (`sections.rules.SETTINGS`). They only change the dashboard, not the journal.
- Checked by drawing the section and the switches on their own in Chromium at 320, 600 and 1100px, light and dark, with invented books.

## F37 — The Librarian favors books for active challenges

✅ Built (2027-01-01). Asked by the user on 2027-01-01: its suggestions focus on books that fill active challenges.

1. **Active** is a challenge of the reader's current year (F35) with an empty square. Custom challenges are left out: their prompts are free text, which Inkwell can't check.
2. **Which books:** those of the TBR that fit an empty square, by the challenges' own rules (`challenge.rules.fits`), so both always agree.
3. **The answers come first:** among the books that meet the reader's answers, one that fills a square is picked before the others. With none, it picks as it does now. The same goes for the random pick.
4. **The dice stay fair:** the reader chose those books, so each keeps the same chance.
5. **It says why:** the picked book names the challenge and the square it would fill, with a link to the challenge's page.
6. **Books already picked** in the visit still aren't repeated until the others were.
7. **Tests:** no challenges, all full, a book for two challenges, answers that leave no such book, a custom challenge alone, and a pick after all of them were shown.

**Outcome (F37)**

- **Which books:** `challenges/open-challenges.rules.fittingSquares`, through `challenge.service.getFittingSquares`. A book already on a challenge doesn't count for it again, nor one on any of the year's bingos for another bingo.
- **Picking:** `librarian.rules.pickAny` takes the books to favor, and `pickByAnswers` passes them on after the answers. They always come first (question 63).
- **The switch:** "For my challenges" (`librarian/Picks.tsx`), on each time the page opens (question 64), only there with an empty square in a challenge that isn't custom, whatever the dashboard shows.
- **The reason:** the picked book names one square for each challenge it fits, with a link to the challenge. Not with the switch off, nor for the dice.
- **The dice's books** (asked by the user on 2027-01-01): two tabs in the dialog. "Whole TBR" is the list as before. "For a challenge" lists the challenges with the number of TBR books that fit each (`librarian/Dice/ChallengeChoice.tsx`), and puts up to 20 of the chosen one's on the die, picked by chance, in place of those there; "Whole TBR" then opens with none ticked. One with a single book can't be chosen, and there are no tabs when none has two.

## F38 — Physical books first in the challenges' suggestions

✅ Built (2027-01-01), in `challenge.service.suggestBooks`, so in the journal and on the dashboard. Asked by the user on 2027-01-01.

1. **The suggestions** of an empty square (`challenge.service.suggestBooks`, 5 at a time) take the fitting books owned as physical first, then fill up with the others. Within each group they're still random, so they change each time.
2. **A book in several formats** counts as physical if that's one of them.
3. **Squares that ask for another format,** such as an audiobook, still only suggest what fits.
4. **Tests:** more than 5 physical ones, fewer, none, and a book with two formats.

## F39 — Turn off the journal's spreads in the settings

✅ Built (2027-01-01). Asked by the user on 2027-01-01. **It means** choosing which sections the journal has (TBR tracker, mosaic, Booktris, graveyard…), as the dashboard's sections are chosen in 10e, and not as showing one page instead of two side by side.

1. **Where:** a list of the sections in the settings, each with a switch, like `settings/Dashboard/AvailableStats.tsx`. The cover and the contents are always there.
2. **Stored** as the hidden ones, so that a section built later is shown to everyone. **Needs a migration,** to be run on Supabase before the deploy.
3. **A hidden section** is left out of the contents, the pages, the sidebar and the images to save, added to those a year doesn't have (`notebook.rules.hiddenSections`). Its address goes to the contents, as it does for those.
4. **Nothing is deleted:** its series, challenges, epitaphs and choices are there again when it's turned back on, and the TBR keeps being recorded.
5. **Sections that use another's data** keep working: the matrix with "Book of the month" hidden, and the dashboard's and the Librarian's challenges with the journal's hidden. Their links into a hidden section are left out.
6. **Tests:** each one hidden, all of them, a past year, a hidden section's address, the pages still paired right, turning one back on, and axe.

**Outcome (F39)**

- **The settings** have a "Journal" tab of their own (asked by the user), with a switch for each section that's built (`settings/Journal/`), the same for every year.
- **Stored** in `User.hiddenJournalSections`, by slug. `notebook.service.describeJournals` adds them to those a year doesn't have, which the pages, contents, sidebar and images already go by. With all of them off, the contents link to the settings.
- **Links from elsewhere:** the dashboard's challenges and the Librarian's picks have none while the journal doesn't have the challenges (`notebook.service.isSectionShown`).
- **To do by the user:** run the migration `20270101120000_add_user_hidden_journal_sections` on Supabase before the next deploy.

## F40 — Goals, and the dashboard's missing numbers, in the journal

✅ Built (2027-01-01). Asked by the user on 2027-01-01: a page for the daily, monthly and yearly goals, with how many times each was reached, and whatever the dashboard shows that the journal doesn't, with the journal's look.

**Already in the journal:** the pages, formats and finished books of each month ("The year in numbers"), the genres ("Then vs now", mosaic), the authors, the year's goal (on the mosaic) and the daily goal's days (reading tracker).

**Only on the dashboard:** the monthly goal, the three goals together, the year's best streak, the covers of the books read on each day (calendar), and the covers of the books finished in each month.

1. **The goals page,** a section of every year's notebook, drawn by hand like the rest:
   - **Yearly:** the books finished against the goal, and how many times over it was reached.
   - **Monthly:** the 12 months, each with its books against the goal, and how many months reached it.
   - **Daily:** how many days reached the goal, by month, and in all. The days themselves stay in the reading tracker, with a link to it.
2. **Worked out, never stored,** by the same rules as the dashboard's and the reading tracker's, so the numbers always agree. Months and days to come are left empty, by the reader's day (F35).
3. **The best streak** goes on the goals page.
4. **The covers by day and by month** get a page each among the statistics, if the user wants both (question 69).
5. **Read-only:** goals are still set on the dashboard and in the settings. A goal that isn't set has a line that says so, with a link to the settings in this year's notebook.
6. **Saved as images** like the other pages (F10), and in the contents and the sidebar.
7. **Tests:** no goals, each one alone, goals passed several times, a past year, January, the biggest counts, 320px, axe, and the image.

**Outcome (F40)**

- **The goals page** (`journal/goals/`, section `goals`) is the first after the contents, with its own switch in the settings. Its numbers are in `goals/goals-reached.service.ts`, from the dashboard's counts and the reading tracker's days. A month's box has a star once it reached the monthly goal, or the daily one on every day.
- **A past year** has it only if it had a goal or days read, as for the other sections a year never used.
- **"Covers by month"** (`statistics/MonthCovers.tsx`), a small wooden shelf on the page for each month (chosen by the user over plain lines and one big bookcase), is the second of the statistics, so those after it moved one address on. The user didn't want the covers by day.
- **Books dated only by year** aren't in a month, as on the dashboard: they count for the yearly goal, and the covers' page says how many there are.
- **With one more page first,** the mosaic's key and squares face each other when the series take 2 or 4 pages, and no longer with 1 or 3. The book of the month no longer faces its matrix.
- No migration.

## F32 — A public home page

✅ Built. Asked by the user on 2026-12-31, as the last of the fixes: a home page anyone can open, with the public books and an example of the journal.

A first version was built and removed the same day, at the user's request. What was wrong with it:

- It looked like random shelves in the middle of the page, not lifelike.
- The pages inside an opened book were bigger than its cover.
- An opened book was ugly and empty, and not inviting at all.
- There were no journals.

**Decided by the user (2026-12-31):**

- **A library at night,** and more lifelike than the first version. A clicked book slides out of its shelf and opens.
- **The shelves come first.** What fills them is decided after.
- **Visual examples before building.**
- **Anyone can create an account from it** (question 46).

**Steps,** one at a time:

| Step | What | Status |
|---|---|---|
| F32a | **The shelves:** the room and its empty bookcase, on a computer and on a phone. Examples first, then the page with the one picked | ✅ built (2026-12-31) |
| F32b | **What fills them:** decided with the user, on the finished shelves (questions 52 to 54). Nothing is built | ✅ decided (2026-12-31) |
| F32c | **Filling them:** the books and objects on the shelves, and the journal on the seat or the windowsill, still closed | ✅ built (2026-12-31) |
| F32d | **Opening a book:** how it leaves the shelf, and what's inside it | ✅ built (2026-12-31) |
| F32e | **Opening the journal:** the real notebook, turning between its fun pages, with made-up data | ✅ built (2026-12-31) |
| F32f | **Going public:** "Create an account" beside "Sign in", search engines and sharing, `/privacy`, `AGENTS.md` and the browser tests | ✅ built (2027-01-01) |

**F32a, outcome (2026-12-31):**

- **The room,** picked by the user from four drawn examples: the moonlit window, with the shelves in the walnut of another example. A computer has the window between bookcases, with 16 shelves; a phone has 2 shelves under the moon, and all of it fits on the screen (the user, after trying 4).
- It's shown at `/` to anyone not signed in, from now on (asked by the user), with only a "Sign in" button. `proxy.ts` rewrites `/` to `/welcome` when there's no session cookie; with an expired one, `/` still goes to `/login`.
- **It moves** (asked by the user): clouds drift behind the window's bars, three stars twinkle, and the phone room's candles flicker (`welcome/Night.tsx`, placed by `lib/night-scenes.ts`). Still with reduced motion. For everyone else there's no way to pause it, which WCAG 2.2.2 may ask for (settled in F32f).
- **Signing out goes to `/`,** so to the library (asked by the user).
- The rooms are two pictures (`public/assets/library/objects.jpg` and `shelves-tall.jpg`; a changed picture needs a new name, or the old one stays cached), drawn for this page by a small ray tracer that isn't in the repository. Seen straight from the front, so every shelf is a rectangle that books can be placed on in F32c.
- `components/pages/welcome/Library.tsx` fills the window with the picture at any size.

**F32b, decided by the user (2026-12-31):**

- **The books:** 30 (56 since F32c) of the shared catalog, picked at random, only among those with a synopsis, a cover, an author and a genre: 125 of the 1,410 in the local catalog. Supabase's weren't counted.
- **No erotica:** none with that genre, or with words like erotic, smut or BDSM in the title or tags. Steamy romances can show.
- **Objects between the books,** such as a globe, a plant, an hourglass and an ink bottle. Some books stand, some lean and some are stacked. All of them open.
- **One journal,** not on the top shelf any more: it lies on the window seat on a computer, and on the windowsill, between the candles, on a phone. It has all the fun pages, playing their animations: the mosaic with the goal reached, Booktris full, the matrix with a winner, a bingo completed.
- **On a phone,** 14 of the 30 fit on its 2 shelves.

**F32c, the objects (2026-12-31):**

- **Drawn into the room's pictures,** so the lamps light them and they cast shadows. They're not separate elements, and can't be clicked.
- **On a computer:** a globe, an hourglass, an ink bottle with a quill, a porcelain jar, a clock and an aloe, one to a shelf, with a trailing plant whose vines hang over the shelf below. The last of the 8 whole shelves has none, for books only. A jar and another trailing plant are on the shelves cut off at the sides.
- **On a phone:** only a globe, on the right of the top shelf, and an ink bottle, on the left of the bottom one. The user had the aloe and the hourglass taken out.
- The books go around them, and must not cover the vines.

**F32c, the books (2026-12-31):**

- **56 books on a computer and 14 on a phone,** standing, leaning, lying, and four (one on a phone) with their covers facing out. First 30, until the user asked for the 6 empty shelves cut off at the sides to be filled too; narrower windows show fewer of those. They're elements over the picture (`welcome/Books.tsx`) that open since F32d.
- **Where each one goes** is worked out in `lib/bookshelves.ts`, from the free part of each shelf, measured on the drawing. Thicker with more pages. Cloth colors are for each book's place, and titles are sized to fit their spine; the longest are cut.
- **Picked by** `books/public-books.service.ts`, never the same title twice. There are 40 picks, each made again at most once an hour, and a visit gets one of them.
- **Typewriter lettering** on the spines (asked by the user), turned with a rotation: Safari writes vertical text across the spine when it's also cut to two lines.
- A cover facing out isn't one of Google's when there's another, as Google has a "no image available" picture that can't be told from a cover.

**F32c, the journal (2026-12-31):**

- **One closed notebook,** lying on the window seat on a computer, and on the windowsill, between the candles, on a phone. It's navy with a gold elastic band and a ribbon, as the app's own. The foot of its pages faces the room, since its cover can hardly be seen lying down. On a phone it's turned at an angle, so its spine shows too (asked by the user).
- **A piece of its own** (`welcome/Journal.tsx`, placed by `lib/journal-places.ts`): it was drawn in the room, then cut out with its shadow, so F32e can take it from there. The rooms' pictures don't have it.

**F32d, outcome (2026-12-31):**

- **How it leaves:** a book slides out of its place, spine first, turns to its cover on the way to the middle, and its cover opens to the left. One lying down straightens as it goes, and one facing out starts from its cover. It goes back the same way, quicker, with "Put it back", Escape or a click beside it, and its place on the shelf is empty meanwhile (`lib/book-flight.ts`, `hooks/use-book-flight.ts`). With reduced motion it's just open.
- **Inside** (`welcome/OpenBook.tsx`, `BookPages.tsx`): a library card glued inside the cover with what's known about the book, its tags in the last row, and a page with its title and synopsis. The pages are smaller than the covers, a short synopsis is written larger, and a long one scrolls. On a phone there's one page, with the card after the synopsis.
- **Synopses are cleaned** of Open Library's Markdown, source links and lists of other editions (`plainSynopsis` in `books/text.ts`).
- **Every book on the page comes with its details,** so opening one asks the server for nothing. What's sent is only the catalog's, never a reader's.
- Books are a little thicker on the phone, to be tapped easily. Those almost all past the window's sides can't be reached with the keyboard (`hooks/use-cut-off.ts`).
- Don't give the open book's pages an outer shadow: Chrome then draws them over the cover while the book turns.

**F32e, outcome (2026-12-31):**

- **The journal is a button.** It rises from the seat, or from the windowsill on a phone, turns to the reader and opens by itself to its contents (`hooks/use-journal-flight.ts`, `lib/journal-flight.ts`, `welcome/OpenJournal.tsx`). Escape, "Put it back" or a click beside it closes it and puts it back. With reduced motion it's just open. Its code is only loaded when someone is about to open it.
- **It's one solid book all the way** (asked by the user after seeing it): the flight starts with the journal's foot exactly over the picture's (`foot` in `lib/journal-places.ts`), with page edges and a spine while it flies (`welcome/JournalSides.tsx`). On hover only the journal lifts, by its `outline`, and its shadow stays. Both change with the pictures.
- **Every page is the same height,** on the example and in the app: the challenge pages were 4 to 6px taller, and the mosaic 3px on a very wide screen.
- **The real notebook, only to look at** (`OpenNotebook.isExample`, `ExampleContext`, `use-is-example.ts`): titles don't link to books (`common/BookLink.tsx`), nothing can be edited or saved as an image, and turning a page never changes the address. Every page is in the browser from the start, so it asks the server for nothing.
- **A made-up year** (`lib/example-books.ts`, `lib/example-journal.ts`): 84 classics, always in the year before this one. The app's own rules work each page out. Which books and how many was chosen so that Booktris fills up on the last one: adding, removing or reordering a book can break that, and `example-journal.test.ts` says so.
- **Covers are Open Library's,** by their number there. Books with no good one have the drawn cover.
- **"Why I made it"** (`welcome/AboutPages.tsx`) was drafted from the user's answers and approved by them, unsigned. Don't reword it without asking.

**F32f, outcome (2027-01-01):**

- **"Create an account"** beside "Sign in", which opens the login page on creating one (`/login?new=1`). The buttons have the dark theme's colors whatever the reader's, as it's always night there.
- **Search engines** (answered by the user: only the home page) can list `/` and `/privacy`, and nothing else: `app/layout.tsx` says no for every page, and those two say yes. `app/robots.ts` keeps them only from `/api/`, since a page they can't read can't tell them not to list it. Addresses come from `config/site.ts`, which reads Vercel's own `VERCEL_PROJECT_PRODUCTION_URL`.
- **Shared links** (answered by the user: the library) show `app/opengraph-image.jpg`: the room with classics on its shelves and the app's name, drawn once from the real page. It doesn't change with the room, so draw it again if the room changes. Every page has it, with its own title and description, from `app/layout.tsx` (asked by the user, 2027-01-01).
- **A pause button** (answered by the user) in the top left corner stops the clouds, the stars and the candles, and the browser remembers it (`welcome/Room.tsx`, `hooks/use-night-paused.ts`). There's none with reduced motion, when nothing moves.
- **`/privacy`** has a section on visiting without an account, and says that some covers are loaded by the browser from the site they're on.
- **Browser tests** in `e2e/welcome.spec.ts`, with shared books of their own. **Not run yet:** the user runs `npm run test:a11y`.
- **For the user:** after deploying, check that `/sitemap.xml` has the real domain. If it says localhost, turn on "Automatically expose System Environment Variables" in the project's settings on Vercel, and deploy again.

**Rules, whatever fills the shelves:**

1. **Where:** `/` for those not signed in; signed in, `/` stays the dashboard, whose layout requires a reader. So the home page needs a route of its own that the proxy shows at `/`. An expired cookie must not send anyone round in circles.
2. **Public books** only come from the shared catalog (`ownerId` null): never a private document, one an older import saved as shared (`prisma/claim-shared-docs.ts`), who has a book, how many do, or their status.
3. **The journal** uses the real notebook's components with made-up data in the repository: never a real reader's, and nothing in it saves.
4. **Security:** the page's service takes no `userId` and returns only what's shown. Visits are cached or limited, so they can't load the database.
5. **An opened book's pages** are smaller than its cover, and never look empty when little is known about the book.
6. **Tests:** signed out, signed in and with an expired cookie; no private book or reader's details; 320px, the keyboard, reduced motion and axe.
7. **Done when** someone with no account can see what Inkwell is, open a book and a journal, and sign in or create an account.

## Open questions

1. **F1:** answered, below.
2. **F2:** answered, below.
3. **F3:** answered, below.
4. **F3:** answered, below.
5. **F4:** answered, below.
6. **F7:** answered, below.
7. **F5:** answered, below.
8. **F5:** answered, below.
9. **F8:** what is wrong with "The Turnout" and "Kingdom of Ash" now: the wrong edition, wrong details, or a document that never matched? **Answered on 2026-12-31, see F8.**
10. **F8:** is it offered for every book, or only for those imported from Amazon (recommended: every book, since a wrong edition can be added by hand too)? **Answered on 2026-12-31, see F8.**
11. **F8:** when the new one is already in the library with reads of its own, are the reads of both kept on it (recommended), or is the replacement refused? **Answered on 2026-12-31, see F8.**
12. **F8:** do the reader's own cover, authors and page count stay over the new edition's (recommended: ask when there are any), or go? **Answered on 2026-12-31, see F8.**
13. **F9:** the app says "Long" on a book's page and in the Librarian. Is it "Large" only in the filter, or everywhere? **Answered on 2026-12-31: "Long" everywhere.**
14. **F9:** a book with no pages can have a length guessed by the AI. Is it under "No pages" (recommended, since it shows which books still need their pages), or under its guessed length? **Answered on 2026-12-31: both, with a switch, see F9.**
15. **F10:** one image for the two pages of a spread, or one for each page (recommended: the spread on a laptop, the page on a phone, as they're seen)?
16. **F10:** only what is open (recommended to start with), or also the whole year at once?
17. **F10:** what are they for: keeping, printing, or sharing, such as on Instagram, which would want its own shapes? Until the reviews are built, the reading list's image would have made-up stars. **15 to 17 were answered on 2026-12-31, see F10.**
18. **F12:** does the line stay when it says "Book of the year:" and its title, without the link (recommended, since only the ribbon would say it otherwise), or go too? **Answered by the user's change on 2026-12-31: the whole line goes.**
19. **F12:** does the warning when changing a month's book stay (recommended, since that change sets aside choices already made), or go too? **Answered by the user's change on 2026-12-31: it stays.**
20. **F13:** what decides between 5 and 10: the screen (recommended: 5 on a phone, 10 on a laptop), the reader's choice, or one of them everywhere? **Answered on 2026-12-31: 10 everywhere.**
21. **F13:** 5 across fills a page every 35 books, with fireworks each time, and 10 across only at 140. Is that fine (recommended), or should the page have fewer rows of 10? **Answered on 2026-12-31: 140, with no rows of 5.**
22. **F14:** where does the icon go: beside the stars (recommended), before the title, or under the date's stamp? **Answered on 2026-12-31: above the stars, at the top right of the line.**
23. **F15:** a past year with no months to show has no squares either. Does its page stay blank, or say "No books finished in 2025." as the reading list does (recommended)? **Doesn't arise since 2026-12-31: a year with no books has no matrix.**
24. **F16:** does closing it show the cover (recommended), or leave the journal, for the dashboard or a list of the notebooks? **Answered 2026-12-31: its cover.**
25. **F16:** what does it look like: a small button by the page arrows (recommended), a ribbon bookmark hanging from the notebook, or the edge of the cover showing behind the pages? A mock of each can be made first. **Answered 2026-12-31: an X above the notebook, from mocks.**
26. **F17:** in a year with few books a month, do the bars stay short, with the covers at a normal distance (recommended), or spread out until the fullest month fills its row? **Answered 2026-12-31: as in Fable's chart, with the fullest month reaching the edge.**
27. **F18:** is the tab still called "Extension tokens", or "Extension" now that it has the guide (recommended)?
28. **F19:** does "saving the config in both" mean one entry with what both had (recommended, and how it's written here), or two entries that stay and are linked, each with the same reads and status? **Answered on 2026-12-31: one entry with what both had.**
29. **F19:** when they differ, are status, cover, genre and the rest those of the book that stays, filling its blanks from the other (recommended), or chosen one by one? **Answered on 2026-12-31: the details are chosen one by one; the status is worked out, as F8 does.**
30. **F19:** does the merged book keep a list of its editions, with their languages, or only the one that stays (recommended to start with, since no language is stored yet)? **Answered with F8 on 2026-12-31: it keeps its editions, with their languages.**
31. **F19:** if both have a read still going, which goes on: the one with the latest day read (recommended), or is the merge refused until one is finished? **Answered on 2026-12-31: neither: the two become one read, with the days of both.**
32. **F20 (cancelled, no answer needed):** all 12 at random, so a card may have tropes no TBR book fits (recommended, as asked), or some always from the TBR? And does the menu's "8/12" become "14 of 22 tropes in your TBR" (recommended), or go?
33. **F21 to F26:** one of each a year, except the custom ones (recommended), or more? Do all fill by themselves, as those there now? **F21, F22 and F25, answered on 2026-12-31: one a year.**
34. **F21:** which authors: chosen by the reader (recommended), picked from the TBR, or a new one in each square? How many? **Answered on 2026-12-31: drawn from the TBR, only authors new to the reader, 10.**
35. **F22:** every genre on the list, 12 at random, or chosen by the reader? Every genre includes "Children" and "True Crime". **Answered on 2026-12-31: 12 at random from the genres in the TBR.**
36. **F23:** from which decade: the 1900s (recommended, 13 squares), or earlier, with one for "before 1900"? Does it wait for 11.2e (recommended)? **Answered on 2026-12-31: from the 1900s, with one for "before 1900", and it waits for 11.2e.**
37. **F24:** what are its rules: dice or a free choice of space, how many spaces, one lap or the whole year, and are there money, properties or chance cards?
38. **F25:** is this what "previous book" means: each book sharing something with the one before? If so, does Inkwell find what they share (recommended), or does it ask for one thing each time, such as a title starting with the last letter of the one before? **Answered on 2026-12-31: a different thing for each frame, see F25.**
39. **F26:** only free text, filled by hand (recommended to start with), or also squares Inkwell can check, chosen from the bingo's prompts? How many squares at most? **Answered on 2026-12-31: only free text, at most 12.**
40. **F27:** publishers of the books finished that year (recommended), or of every book owned? A list with covers, or squares to fill as in the series tracker?
41. **F28:** is it the percentage of an earlier day in the streak log (recommended, and how it's written here), today's in the progress form, or one with decimals, which the form refuses now? **Partly answered on 2026-12-31:** any past day in the streak log, typed the way the book is tracked. For a position past the next day's or under the day before's, the user said "update the current day to the new position", so point 3's refusal no longer holds. Still to ask: whether the other days move too.
42. **F29:** a picture of the year that builds itself (recommended), or a game to play, with pieces to move and turn? In the journal, or on a page of its own? **Answered on 2026-12-31: it builds itself, in the journal, see F29.**
43. **F30:** "1–8 of 71" (recommended), or "Books 1 to 8", without the total? **Answered on 2026-12-31: "1–8 of 71".**
44. **F32:** replaced by question 52.
45. **F32:** replaced by question 53.
46. **F32:** can anyone create an account from it, or is it only to look at for now? **Answered on 2026-12-31: anyone can.**
47. **F31:** does "Starts with “The”" also take "O", "A", "Os" and "As"? "A" can't be told from the English one, so "A Court of Thorns and Roses" would fit too. Recommended: only "O", "Os" and "As", or a prompt of its own.
48. **F31:** is an article skipped in every title (recommended, simple, with a few English ones such as "As I Lay Dying" under the wrong letter), or only when the title has another sign of being Portuguese, such as an accent or "de"?
49. **F33:** are the books of all the shelves added together, Wishlist and DNF included (recommended, and how it's written here), or must an author have more than two on the same shelf? **Answered on 2026-12-31, once built: neither: only the books finished in the year.**
50. **F33:** what does a past year's notebook show, since the shelves are only known as they are today: no author tracker (recommended), or the same one as this year's? **Answered on 2026-12-31, once built: its own, by that year's reads.**
51. **F33:** does a drawer's number count every book on the shelves (recommended), or only those already read? **Answered on 2026-12-31, once built: those finished in the year.**
52. **F32b:** which books, and is erotica left out? **Answered on 2026-12-31: 30 random ones with a synopsis, without erotica.**
53. **F32b:** a journal for each fun page, or one with all of them, and where? **Answered on 2026-12-31: one, lying on the window seat, or on the windowsill on a phone.**
54. **F32b:** what else is on the shelves? **Answered on 2026-12-31: objects between the books.**
55. **F32e:** which pages? **Answered on 2026-12-31: the mosaic, Booktris, the matrix and a completed bingo, with the reading tracker, the book of the month, the genre stamps, the author drawers and the graveyard, and one or two pages about the app and why it was made.**
56. **F32e:** whose books? **Answered on 2026-12-31: well-known classics.**
57. **F32e:** open to which page? **Answered on 2026-12-31: to the contents, after its cover.**
58. **F34:** what looks weird: empty space, the notes' size or tilt, the covers, the shadows? In which browser, and as a post or a story? The saved image would help most. **Answered on 2027-01-01, with the image: it doesn't look like the journal's page.**
59. **F35:** when the browser is in another timezone than the saved one, such as on a trip, which wins: the one saved in the settings (recommended, so the phone, the laptop and the server always agree), or the browser's? **Answered (2027-01-01):** the browser's. The settings show it, not editable.
60. **F35:** what's already recorded stays on the day it was given (recommended), or are the TBR's days worked out again when the timezone changes? **Answered (2027-01-01):** it stays.
61. **F36:** only each challenge's progress (recommended), or also its squares in miniature, or the covers of the books in them? **Answered (2027-01-01):** something visual, in one section with a tab for each challenge. The whole section or only some challenges can be turned off in the settings.
62. **F36:** with no challenge that year, is there an invitation to start one, with a link to the journal (recommended, this year only), or is the section left out? Do full challenges stay, marked as complete (recommended)? **Answered (2027-01-01):** the section is left out, and full challenges aren't shown.
63. **F37:** always first (answered 2027-01-01).
64. **F37:** a switch on the page, "For my challenges", that starts on (answered 2027-01-01).
65. **F38:** only in the suggestions; the Librarian doesn't change (answered 2027-01-01).
66. **F39:** a section of the journal (answered 2027-01-01).
67. **F39:** the same for every year (answered 2027-01-01).
68. **F40:** once, when its number is met, with how far past it the year went (answered 2027-01-01).
69. **F40:** only those of each month (answered 2027-01-01).
70. **F40:** as its own section, right after the contents (answered 2027-01-01).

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
