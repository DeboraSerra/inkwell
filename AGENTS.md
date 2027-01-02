# Agent guide: Inkwell

Read this before changing anything in this repository. It explains what is being built, where things stand, and the rules every agent must follow.

## What this project is

**Inkwell** is an online reading journal. It's built for one person but designed to support more users later. You can:

- Import your Kindle library through a Chrome extension. The imported books form the **ebook TBR** list.
- Keep a **physical TBR** (added by hand or by search) and a **wishlist** (added by ISBN or search).
- Log reading sessions, review finished books, and track flexible **reading goals**. The default goal is books per year.
- Have the Claude API enrich each book with genres, tropes, tags and a length category.

The project started as a "book categorizer". The repo folder name still reflects that.

## Repository layout

| Path | What it is |
|---|---|
| `inkwell/` | The app: Next.js 16 (App Router), React 19, Tailwind 4, Prisma 7 + Postgres, Firebase Auth |
| `extension/` | Chrome extension (MV3) that scrapes the Amazon Kindle content list. **The misspelling is intentional for now; don't rename it without asking.** |
| `extension/build.mjs` | Builds the Chrome Web Store package for a deployed origin (`node extension/build.mjs https://<domain>`) into `extension/dist/` (gitignored). The source folder stays set up for localhost. Steps are in `docs/plan/phase-12-quality-deploy.md`. |
| `docs/plan/` | **The plan, and the source of truth for scope and status.** `README.md` holds the decisions and the phase index; there is one file per phase. |

Key files in `inkwell/`:

| Path | Purpose |
|---|---|
| `src/proxy.ts` | Optimistic auth redirect (checks only that the cookie exists). Next 16 calls this `proxy`, not `middleware`. `/login`, `/privacy`, `/welcome` (the public home page, shown at `/` with no session cookie, F32) and public wishlist links (`/wishlist/<token>`, Phase 8.2f) are its only public pages. |
| `src/app/privacy/page.tsx` | Public privacy policy, linked from the extension's store listing. **Keep it true:** update it when what the app or extension collects, or where data goes, changes. |
| `src/server/` | **The backend**, split into model / service / controller layers by feature module. See "Backend architecture" below. |
| `src/server/auth/` | `auth.guard.ts` (`getCurrentUser`, `requireUser`, `getRequestUser`), `auth.controller.ts` (sign-in/out and API-token server actions), `auth.service.ts`, `user.model.ts`, `api-token.model.ts` |
| `src/config/firebase.ts`, `src/config/firebase-admin.ts` | Firebase client SDK and Admin SDK |
| `src/server/db.ts` | Prisma client singleton (pg driver adapter), the `Db`/`Tx` types and the `transaction()` helper |
| `src/server/errors.ts` | Domain errors (`NotFoundError`, `ValidationError`, `UnauthorizedError`) and `domainErrorResponse()` for route handlers |
| `src/server/books/` | Shared catalog: `isbn.ts`, `dedupe.ts` and `length.rules.ts` (pages to lengths; pure), `book.model.ts`, `book.service.ts` (`findExistingBook`) |
| `src/server/library/` | Per-user library: `status.rules.ts` (statuses, formats and read changes; pure), `library.model.ts`, `read-through.model.ts`, `library.service.ts`, `library.controller.ts`, `manual-book.schema.ts` (zod) |
| `src/server/library/editions.*`, `book-edition.model.ts`, `replaced-book.model.ts` | The editions of a book in the library (F8): keeping several in one entry, replacing one, and merging two entries (`editions.service.ts`; `edition-list.rules.ts` and `merge.rules.ts` are pure). `merge.service.ts` merges two chosen by the reader (F19) |
| `src/server/metadata/` | Book details from Open Library and Google Books (Phase 4a): `metadata.service.ts` (`lookupIsbn`, `searchBooks`, `lookupById`), one `*.provider.ts` per source, `sanitize.ts` (pure cleaners for untrusted fields), `http.ts` (timeout, size cap, day-long cache) |
| `src/server/enrichment/` | AI enrichment (Phase 5b): `enrichment.rules.ts` (request and reply parsing; pure), `enrichment.schema.ts` (zod for the reply), `enrichment.model.ts`, `enrichment.service.ts` (`enrichBook`). The Anthropic client is `src/config/anthropic.ts` |
| `src/server/journal/` | Reading progress (Phase 9a1): `progress.rules.ts` (measures, percentages, how much was read each day; pure), `tracker.rules.ts` (a year of those days for the notebook's reading tracker, Phase 11e; pure), `progress.schema.ts`, `reading-session.model.ts`, `journal.service.ts`, `journal.controller.ts` |
| `src/server/goals/` | Reading goals (Phases 9b1 and 9b8: books per year, books per month and percentage per day, each for one year): `goal.rules.ts` (the kinds, the years open for goals, progress; pure), `goal.schema.ts`, `reading-goal.model.ts`, `goal.service.ts`, `goal.controller.ts`. `goals-reached.service.ts` is how a year's went, for the journal (F40) |
| `src/server/dashboard/` | Which dashboard sections a reader shows (Phase 10e): `sections.rules.ts` (the list; pure), `sections.schema.ts`, `dashboard.service.ts`, `dashboard.controller.ts`. Their places are in `src/lib/dashboard-layout.ts` |
| `src/server/notebook/` | What a reader makes of a year's journal (Phase 11): `notebook.request.ts` (whether this browser's notebook has two pages side by side, from a cookie, which decides how many series fit on a page), `notebook.rules.ts` (the cover's message, and which sections a year doesn't have: a past one those it never used, any year the matrix with fewer than two books of the month; pure), `notebook.schema.ts`, `notebook.model.ts`, `notebook.service.ts`, `notebook.controller.ts` |
| `src/server/series/` | The series a reader tracks in a year's notebook (Phase 11d, `TrackedSeries`), named freely by them, with how many books each has and the library books in its squares (`TrackedSeriesBook`): `series.rules.ts` (limits, how they fill pages, how a square looks; pure), `series.schema.ts`, `tracked-series.model.ts`, `series.service.ts`, `series.controller.ts` |
| `src/server/challenges/` | Reading challenges (Phase 11g, `Challenge`, `ChallengeSquare`): cards of squares that a year's finished reads fill by themselves, one of each kind a year, for the tropes one of each genre, and another bingo each time the year's are full. The bingo's ready prompts and how a card is dealt are in `bingo.rules.ts` (pure). Which read is in a square is worked out, not stored, except a bingo square's book once the reader changes it, and every book of a custom challenge, which the reader writes (F26, `custom.rules.ts`). A year has only as many as its list has lines (`challenge-lines.rules.ts`): `challenge.rules.ts` (what squares ask, which reads fit, filling them; pure), `challenge.schema.ts`, `challenge.model.ts`, `challenge.service.ts`, `challenge.controller.ts` |
| `src/server/favorites/` | The reader's book of each month (Phase 11h1, `MonthPick`), picked from the dashboard's books by month and changed any time: `favorites.rules.ts` (a pick only counts while its read still ends in that month; pure), `favorites.schema.ts`, `month-pick.model.ts`, `favorites.service.ts`, `favorites.controller.ts` |
| `src/server/graveyard/` | The DNF graveyard (Phase 11j), a grave for each read given up on in a year, with the epitaph the reader wrote (`Epitaph`, never sent to the AI): `graveyard.rules.ts` (their order, dates and pages; pure), `graveyard.schema.ts`, `grave.model.ts`, `epitaph.model.ts`, `graveyard.service.ts`, `graveyard.controller.ts` |
| `src/server/reading-list/` | The reading list (Phase 11k), a year's finished reads on library cards: `reading-list.rules.ts` (its pages, and which card has a read; pure), `reading-list.model.ts`, `reading-list.service.ts` |
| `src/server/reviews/` | The book reviews (Phase 11.2), a page of the year's notebook for each finished read, at `/journal/<year>/reviews/<read id>` (`lib/journal-pages.reviewPath`): `review.rules.ts` (pure), `review.model.ts`, `reviews.service.ts`, `review.schema.ts`, `reviews.controller.ts` (the ratings, 11.2b). Only their reader sees them, and they're never sent to the AI |
| `src/server/publishers/` | The publishers of a year's finished reads (F27), as drawers on one page of the notebook: `publishers.rules.ts` (joining; pure), `publishers.model.ts`, `publishers.service.ts`. Which spellings are the same is in `books/publisher.rules.ts`. `Book.guessedPublisher` is one found by title and author only: never use it to tell editions apart |
| `src/server/authors/` | The authors of a year's finished reads (F33), with their books on the TBR, on the same drawers as the publishers: `authors.rules.ts` (pure), `authors.model.ts`, `authors.service.ts`. The cabinet is `components/pages/journal/cabinet/`, and which share its last drawer is in `lib/drawers.ts` |
| `src/server/matrix/` | The year's book matrix (Phase 11h), where each month's book is against every other: `matrix.rules.ts` (the pairs, wins and places; pure), `matrix.schema.ts`, `matrix-choice.model.ts` (`MatrixChoice`, one row per pair of reads), `matrix.service.ts`, `matrix.controller.ts` |
| `src/server/tbr/` | What enters and leaves a reader's TBR (Phase 11b, `TbrEvent`): `tbr.rules.ts` (whether a change needs a row, what a row adds or takes away, and the tracker's months; pure), `tbr-event.model.ts`, `tbr.service.ts`. **Anything that changes a book's status or formats, adds it or removes it calls `recordTbrChanges` in the same transaction,** after `lockUserBook` |
| `src/components/pages/journal/` | The journal's notebook (Phase 11). `Notebook.tsx` stays open in `journal/[year]/layout.tsx` through `NotebookContext`; pages hand it their content (`OpenedNotebook.tsx`). Turning: `hooks/use-page-turn.ts`, `hooks/use-page-gestures.ts` (arrows and swipes), `Leaf.tsx`, `lib/page-bend.ts` |
| `src/server/plan/plan.rules.ts` | What a reader's plan leaves out (`lockedSections`), nothing until Phase 15 |
| `src/server/librarian/` | The Librarian (Phase 9g), which picks one TBR book: `librarian.rules.ts` (the picking, with chance passed in; pure), `librarian.schema.ts`, `librarian.model.ts`, `librarian.service.ts`, `librarian.controller.ts` |
| `src/server/rate-limit/` | Per-user request limits counted in Postgres: `consumeRateLimit` throws `RateLimitError` (HTTP 429) |
| `src/types/` | **Every named type and interface**, one file per module: `books.type.tsx` (catalog, shelf books, lookups, search, the book form), `library.type.ts`, `shelf.type.ts`, `dates.type.ts`, `imports.type.ts`, `metadata.type.ts`, `auth.type.ts`, `rate-limit.type.ts`, `server.type.ts` (`Db`, `Tx`, error codes), `ui.type.ts` (components and hooks), and `index.tsx` (`ShelfType`, `UserType`). See "Types live in `src/types/`" below. |
| `prisma/schema.prisma`, `prisma/migrations/` | Database schema and migrations |
| `prisma/seed.ts`, `assets/lists/` | Idempotent seed for the curated genres and tropes |
| `prisma/load-env.ts` | Loads `.env.local`, then `.env`, for the Prisma CLI and the seed |

## Current status

See `docs/plan/README.md` for live status. At the time of writing:

- ✅ Phase 0: security upgrades (Next 16.4, Prisma 7, npm `overrides`). Next is 16.4.5 since Phase 5.0 (2026-11-21).
- ✅ Phase 1: Firebase Google sign-in → httpOnly `__session` cookie; API tokens; `/settings`; `GET /api/me`
- ✅ Phase 2a: shared `Book` catalog, `BookGenre`/`BookTrope`, dedupe and ISBN helpers, Vitest
- ✅ Phase 2b: `UserBook` library, status/ownership rules (`src/server/library/status.rules.ts`), `library.service.ts` / `library.model.ts`
- ✅ Backend refactored into model / service / controller layers under `src/server/`; Biome enforces the boundaries
- ✅ Phase 2c: `Shelf`/`ShelfItem`, system shelves per user kept in sync with status and ownership, sparse ordering (`src/server/shelves/`)
- ✅ Phase 3a: `UserBook.formats`, status as the list, `ReadThrough` read history; the shelves from 2c are removed
- ✅ Phase 3b: manual add at `/books/new`, validated with zod (`library/manual-book.schema.ts`)
- ✅ Phase 3c: extension import through `POST /api/imports/amazon` (`src/server/imports/`), run on the real Amazon page; the import dialog asks Books or Docs, since the Docs tab's address can't be relied on
- ✅ Phase 3d: browse, filter and move books at `/books/shelves`
- ✅ Phase 4a: metadata providers (Open Library, Google Books) and the per-user rate limit
- ✅ Phase 4b: add by ISBN on `/books/new` (ISBN and Manual tabs); covers through `components/common/BookCover.tsx`, with Open Library and Google covers served by Next's image optimizer (`images.remotePatterns` in `next.config.ts`)
- ✅ Phase 3's "Done when" list checked on 2026-11-08
- ✅ Three fixes before 3e (`docs/plan/phase-3-mvp.md`): moves to DNF from every list, shelf search keeping the shelf, and decoding `&amp;` in Amazon text (`books/text.ts`). `prisma/backfill-decode-entities.ts` was run locally and on Supabase on 2026-11-14. Checked signed in by the user
- ✅ Phase 3 closed on 2026-11-15 (`docs/plan/phase-3-mvp.md`, "Closed"):
  - 3e polish: the import dialog shows the account, the options page is restyled, `/settings` has a token copy button, and shelves have a books-per-page select (`?per=`, the `shelfPerPage` cookie, or 10 on phones and 30 elsewhere).
  - 3e polish, continued: clamped titles (`BookCard/BookTitle.tsx`), `PartialDateField` auto-advance (`lib/date-input.ts`), read dates on cards with "+N" (`library/read-label.rules.ts`; a year alone in full), audiobook length (`library/audio-length.rules.ts`), past reads by date (`library/read-order.rules.ts`), and extension 2.2.0.
  - 3f purchase dates: `UserBook.acquiredAt`, `imports/acquired-date.rules.ts`, the "Acquired" field, `?sort=`. Each shelf's default sort is in `DEFAULT_SORTS`: Finished by last read; Wishlist, Reading and DNF by newest added; TBR and Owned by newest purchase. Extension 2.3.0 sends `acquiredText` and is uploaded.
  - Docs imports: matched against the reader's library, then their own documents, then the shared catalog, and private only when unmatched. `prisma/merge-duplicate-docs.ts` merges duplicates; the 88 on Supabase were merged by hand. The catalog step still needs a deploy.
  - 3g: the "Owned" tab (`?shelf=owned`, `OWNED_SHELF` and `SHELF_TABS` in `library/shelf-filters.ts`, `formats: { isEmpty: false }`).
- ✅ Phase 4c built: a Search tab on `/books/new` (`SearchLookup.tsx`, with the preview and add form shared in `BookPreview.tsx`), `GET /api/books/search` (`app/api/books/search/route.ts`), `lookupId` on each provider and `metadata.service.lookupById`, and `library.service` `searchForLibrary`, `previewSearchResult` and `addBookFromProvider`. Checked by the user. Follow-up built: after an add by search or ISBN, `after()` in the controller runs `saveSynopsis` (now `finishAdd`, 5b3) → `books/book.service.fillMissingDescription` (Open Library via `fetchDescription`, an edition's work; never overwrites, skips private books).
- ✅ Phase 4d built: "Scan barcode" on the ISBN tab (`ScanBarcodeButton.tsx`, `barcode-scan.ts`, `books/barcode.rules.ts`). The photo is read in the browser with `BarcodeDetector` or `barcode-detector` 3.2.3, and the WASM is served from `public/vendor/` by `scripts/copy-zxing-wasm.mjs`. Live scanning is built too (`LiveScanButton.tsx`: camera video in a dialog, read about 5 frames a second). Both checked by the user on a laptop and a phone.
- ✅ Phase 4 closed on 2026-11-15 (`docs/plan/phase-4-adding-books.md`, "Checked": 21 of 21).
- ✅ Phase 5a built (2026-11-21): one add form on `/books/new`, with no tabs. The ISBN field is first, with "Look up" and "Scan barcode" (`IsbnLookupField.tsx`); the title searches as you type in a dropdown (`TitleSearchField.tsx`, shadcn's `ui/combobox.tsx`); a found book fills the form locked, with "Not this book" to start again. `AddBookTabs.tsx`, `IsbnLookup.tsx` and `SearchLookup.tsx` are gone; the tabs mentioned in the Phase 4 lines above no longer exist.
- ✅ Phase 5b5–5b7 built (2026-11-22): genre, trope and tags on shelf cards (`BookCard/CardPill.tsx`), the genre and trope filter (`BookShelf/TopicFilter/`, tropes by genre through `GenreTrope`), search over tags, genres and tropes (`Book.tagSearch`), tap-friendly tooltips (`common/TapTooltip.tsx`), reader edits on `UserBook` (`genreEdited`/`tropeEdited`/`tagsEdited`, `new/TopicsField.tsx`), and `/privacy` covering Anthropic. 5b5a (telling genre from tags on cards) is pending.
- ✅ Phase 5b4 built (2026-11-22): imports and the backlog go through Message Batches (`EnrichmentBatch`, `enrichment.service` `submitEnrichmentBatch` / `collectEnrichmentBatches`), collected by the daily `app/api/cron/enrichment` route (`CRON_SECRET`, `inkwell/vercel.json`).
- ✅ Phase 5b1–5b3 built (2026-11-21): the synopsis lookup by provider id or ISBN after a manual add (`Book.descriptionCheckedAt`); `enrichment/enrichment.service.enrichBook` (Haiku 5.5, structured output, curated lists only); and `library.service.finishAdd`, run in `after()` by every single add: synopsis, then enrichment (rate-limited by `AI_ENRICH`).
- ✅ Phase 9.0 built (2026-11-28): the book's page at `/books/<UserBook id>` (`app/(app)/books/[book]/page.tsx`, `components/pages/books/details/`, `library.service.getBookDetails`), opened by clicking its card. `BookCardMenu`, `BookDialogs/`, `formats.tsx` and `topics-context.tsx` moved to `components/common/`.
- ✅ Phase 8.3 built (2026-12-26, `docs/plan/phase-8-3-fixes.md`): the title search keeps the typed title, found books replace the reader's matching documents, and hearts on the Wishlist (`UserBook.hearted`, `common/HeartButton.tsx`; hearted books come first, and leaving the Wishlist clears the heart). `prisma/claim-shared-docs.ts` repairs documents saved as shared books, which are never matched (run on Supabase on 2026-12-26).
- ✅ Phase 9a1 built (2026-12-26): reading progress (`ReadingSession`, `src/server/journal/`, `common/TrackProgress.tsx`) by page, percentage, time listened or time remaining, on the dashboard only, with the days each book was read and a day streak.
- ✅ Phase 9b1 built (2026-12-26): the yearly reading goal (`ReadingGoal`, `src/server/goals/`), one per year, set on the dashboard (`dashboard/YearGoal/`) when there's none and changed in Settings → Dashboard.
- ✅ Phase 9b3 built (2026-12-26): the reading calendar on the dashboard (`dashboard/ReadingCalendar/`, `stats.service.getReadingMonth`), the covers of the books logged as read each day, in a pile. Other months load through `stats.controller.loadReadingMonth`.
- ✅ Phase 9b4 built (2026-12-26): the books finished in each month of this year (`dashboard/BooksByMonth/`, `stats.service.getFinishedByMonth`), bars of covers with no chart library.
- ✅ Phase 9b5 built (2026-12-26): this year's finished books by format, shadcn's chart as a donut (`dashboard/BooksByFormat/`, `stats.service.getFormatBreakdown`). A book with several formats counts in each. Charts use shadcn's `ui/chart.tsx` and the `--chart-1` to `--chart-5` colors, all from the app's palette.
- ✅ Phase 9b6 built (2026-12-26): this year's most read genres (`dashboard/BooksByGenre/`, `stats.service.getGenreBreakdown`), the top 4 and "Other". One genre per read, the one its card shows (`library/book-topics.rules.shownGenre`).
- ✅ Phase 9b7 built (2026-12-26): this year's most read authors (`dashboard/BooksByAuthor/`, `stats.service.getAuthorBreakdown`), only those with 2 or more finished reads.
- ✅ Phase 9b8 built (2026-12-26): the dashboard's year select (`dashboard/YearView.tsx`, `YearSections.tsx`, `dashboard.controller.loadDashboardYear`; never in the address) and goals by year for books per year, books per month and percentage per day (`YearGoal/GoalTabs.tsx`, `settings/Dashboard/YearGoals.tsx`). "Currently reading" doesn't follow the year.
- ✅ Phase 9g built (2026-12-26): the Librarian page at `/librarian` (`components/pages/librarian/`, `src/server/librarian/`), in the sidebar (on phones, under "More"), with questions (format, mood, series, genre, trope, length), a random pick, or dice rolled for up to 20 chosen TBR books. Rules only, no AI. Phase 16's chat goes on this page.
- ✅ Phase 9 closed on 2026-12-26 (`docs/plan/phase-9-dashboard.md`, 9f): `e2e/dashboard.spec.ts` checks every dashboard section and the dice, with books and for a new reader.
- ✅ Phase 10 closed on 2026-12-27 (`docs/plan/phase-10-profile.md`): the editable profile, name and birthday at sign-up, password reset (`config/firebase-session.changePassword`, `auth.controller.renewSession`), and the dashboard's sections chosen in Settings → Dashboard (`User.hiddenSections`). Supabase needs its two migrations before the next deploy.
- ✅ Phase 11 closed on 2026-12-28 (`docs/plan/phase-11-journal.md`): the journal, a notebook for each year at `/journal/<year>`, with the browser tests in `e2e/journal.spec.ts`. The migrations and the first TBR count to run on Supabase when deploying are in its 11n3.
- ✅ F8 built (2026-12-31): replacing a book with another edition, or keeping several, from "Editions" on its page. Supabase needs its migration before the next deploy.
- ✅ F9 built (2026-12-31): the shelf's filters by length (by pages, or the AI's guess unless "Only by page count" is on) and by language (any edition). `prisma/backfill-languages.ts` asks the AI for the languages of books already in the catalog; the user runs it.
- ✅ F10 built (2026-12-31): the journal's pages saved as images, drawn in the browser by a hidden copy of the notebook (`app/journal-images/[year]`, `lib/page-image.ts`, `components/pages/journal/images/`).
- ✅ F11 built (2026-12-31): one year open at a time in the sidebar's journal (`layout/Sidebar/JournalYears.tsx`).
- ✅ F12 built (2026-12-31): the book of the month's page no longer has a line about the matrix.
- ✅ F13 built (2026-12-31): the mosaic has rows of 10 squares on every screen, 140 to a page, and a color for what isn't known.
- ✅ F14 and F30 built (2026-12-31): the reading list has each book's format icons, and which books are on each card.
- ✅ F15 built (2026-12-31): a year's notebook has the book matrix only once two months have a book of the month.
- ✅ F16 built (2026-12-31): an X above the notebook closes it from any page (`journal/CloseNotebook.tsx`).
- ✅ F17 built (2026-12-31): the dashboard's books by month have their covers the same distance apart in every month, at the end of the bar.
- ✅ F18 built (2026-12-31): the extension's guide is always in the settings too (`common/ExtensionGuide.tsx`).
- ✅ F19 built (2026-12-31): merging two books of the library by hand, from "Editions" on a book's page (`library/merge.service.ts`).
- ✅ F21 built (2026-12-31): the author challenge, 10 authors of the TBR new to the reader (`journal/challenges/authors/`). Supabase needs its migration before the next deploy.
- ✅ F22 built (2026-12-31): the genre challenge, 12 genres of the TBR as passport stamps (`journal/challenges/genres/`). Supabase needs its migration before the next deploy.
- ✅ F26 built (2026-12-31): custom challenges, which the reader writes and fills with their finished books, as a checklist or on another challenge's card (`journal/challenges/custom/`, `challenges/custom.rules.ts`), one at a time. Supabase needs its two migrations before the next deploy.
- ✅ F27 built (2026-12-31): the publisher tracker in the journal (`journal/publishers/`, `src/server/publishers/`), with publishers looked up by the daily job (`books/publisher.service.ts`) and the reader's own (`UserBook.publisher`). Supabase needs its migration and `prisma/backfill-publishers.ts`.
- ✅ F33 built (2026-12-31): the author tracker in the journal (`journal/authors/`, `src/server/authors/`).
- ✅ F29 built (2026-12-31): Booktris in the journal, right before the challenges (`journal/booktris/`, `stats/booktris.rules.ts`).
- ✅ F31 built (2026-12-31): the challenges read Portuguese titles and tags as they do English ones, and every number (`challenges/title-words.rules.ts`, `challenges/portuguese-tags.rules.ts`).
- ✅ F34 built (2027-01-01): the year's records fill their page at any size, so also in its image.
- ✅ F35 built (2027-01-01): every day, month and year is the reader's own. `User.timeZone` follows the browser's (`hooks/use-save-time-zone.ts`). **For "today" on the server use `readerDay(user)` (`auth/reader-day.rules.ts`), or `getReaderDay(userId)` in a service, never `new Date()`.**
- ✅ F36 built (2027-01-01): the dashboard's reading challenges, those with empty squares, in tabs (`dashboard/Challenges/`, `challenges/open-challenges.rules.ts`), with a switch in the settings for the section and for each kind of challenge (`User.hiddenSections`, `challenge:<KIND>`).
- ✅ F37 built (2027-01-01): the Librarian picks the books that fit this year's empty challenge squares first, unless "For my challenges" is off on its page (`librarian/Picks.tsx`, `challenge.service.getFittingSquares`).
- ✅ F38 built (2027-01-01): an empty challenge square suggests the TBR books owned as physical first (`challenge.service.suggestBooks`).
- ✅ F39 built (2027-01-01): a "Journal" tab in the settings turns off sections of every year's notebook (`User.hiddenJournalSections`, `notebook.rules.journalChoices`). Before linking to a section from outside the journal, check `notebook.service.isSectionShown`. Supabase needs its migration before the next deploy.
- ✅ F40 built (2027-01-01): the goals page, first in the journal (`journal/goals/`, `goals/goals-reached.service.ts`), and "Covers by month" in its statistics (`statistics/MonthCovers.tsx`).
- ✅ F32 built (2027-01-01): the public home page, a library at night with catalog books that open and an example journal (`components/pages/welcome/`, `books/public-books.service.ts`). **No page is in search engines unless its own metadata has `robots: { index: true }`** (only `/` and `/privacy`); **every page sets its own `title` and `description`**, which shared links show too, with the picture from `app/layout.tsx`; full addresses come from `config/site.ts`. Its browser tests are in `e2e/welcome.spec.ts`.
- ✅ 11.2a built (2027-01-01): the review page (`journal/reviews/ReviewPage.tsx`), with empty "Thoughts" and "Quotes" boxes (the quotes' until 11.2d).
- ✅ 11.2b built (2027-01-01): the ratings of a finished read (`Review`, `components/common/Rating/`), stars with halves and the reader's own questions to choose them (`lib/rating-guide.ts`), and a spice rating only where it's added, given on the review and offered after finishing a book (`RatingOfferContext`, `hooks/use-offer-rating.ts`). Supabase needs its migration before the next deploy.
- ✅ 11.2h built (2027-01-01): the reading list's lines open their reviews, with the real ratings, and each review goes back to its card.
- ✅ 11.2b2 built (2027-01-01): the formats a read was read in (`Review.formatsRead`), chosen on the review and after finishing. **Anything that counts what was read by format uses `countedFormats` (`reviews/formats-read.rules.ts`), never `UserBook.formats` alone.** Supabase needs its migration before the next deploy.
- ✅ 11.2c built (2027-01-01): the review text (`Review.body`, `journal/reviews/ThoughtsSheet.tsx`, `common/RichTextEditor.tsx`), rich text written on a sheet over the page. **It's stored as the editor's nodes, never HTML:** `reviews/review-text.schema.ts` lists what's allowed, and `WrittenText.tsx` shows it. Supabase needs its migration before the next deploy.
- ✅ 11.2h1 built (2027-01-01): in the author and publisher trackers, those with as many reads are ordered by the average rating of that year's rated reads (`books/drawer-books.rules.drawersInOrder`).
- ✅ Built (2027-01-01): the finished books in the journal's dropdowns open their reviews. **Link a finished book with `BookLink` and its `readId`:** it opens the review in the journal and the book's page elsewhere (`ReviewLinksContext`).
- ⏭️ Next: F24 (Bookopoly), skipped for now (F20 is cancelled, F28 on hold, F23 waits for 11.2e and F25 for 11.2) (`docs/plan/phase-11-fixes.md`), then 11.2d, the quotes (`docs/plan/phase-11-2-reviews.md`). Publishing the extension is in `docs/plan/phase-12-quality-deploy.md`

## Workflow rules

1. **Start from the plan.** Read the relevant phase in `docs/plan/` before coding, and stay within it. If the work needs something the plan doesn't cover, or contradicts it, ask the user first.
2. **Update the plan when you finish.** Mark the phase or sub-phase status in its file and in `docs/plan/README.md`. Add an "Outcome" section listing what was built, any deviations, and anything the user must do.
3. **Don't commit, push, create branches, or open PRs unless the user asks.** Work on the current branch and leave changes uncommitted; the user reviews and commits. Don't stage files either.
4. **Verify before you report.** From `inkwell/`, run `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build`. If a change is visible in the app, also run it (the root `.claude/launch.json` defines an `inkwell` dev server) and check the affected routes. Report failures honestly, with the output.
5. **Ask before doing anything destructive.** Resetting or dropping the database, deleting migrations, or deleting user data all need explicit confirmation. `prisma migrate reset` refuses to run for AI agents without consent; never fake that consent.
6. **The user's own edits come first: build on them, never undo them.** Before changing a file, check what the user changed in it (`git diff`, and any notice that a file changed on disk). Treat what they wrote or removed as the spec, and build your change on top of it. Never revert, re-add or replace their code with your own unless they authorize it for that change: not to match the plan, not to make your change easier, not because you think yours is better. Something they removed stays removed, in every place it appeared. If their change conflicts with the task or looks like a problem, keep it and say so in one line, or ask; then update the plan to match what they chose.

## Backend architecture (model / service / controller)

All backend code lives in `inkwell/src/server/`, grouped by **feature module** (`auth`, `books`, `library`, and later `imports`, `journal`, `goals`). Inside each module, files are named by layer:

| Layer | Files | Responsibility | May import | Must not import |
|---|---|---|---|---|
| **Controller** | `<module>.controller.ts` (`"use server"` server actions), `src/app/api/**/route.ts` (HTTP handlers), `auth/auth.guard.ts` | Entry points. Authenticate (`requireUser` / `getRequestUser`), validate and parse raw input (FormData, JSON, params), call services, map `DomainError`s to form messages or HTTP statuses (`domainErrorResponse`), revalidate and redirect. No business rules and no database access. | services, guard, `next/*`, errors | models, `@/server/db` |
| **Service** | `<module>.service.ts` | Business logic and orchestration: enforces rules, combines models, owns transactions (`transaction()` from `@/server/db`), throws `DomainError`s. Framework-agnostic: no `next/*`, cookies or `Request`. Every function that touches user data takes `userId` first. | its own and other modules' models and services, rules, errors, external SDK adapters in `src/config/` | `next/*`, controllers, guards, the `prisma` client, `@/generated/prisma/client` (types via enums or models) |
| **Rules** (part of the service layer) | `<topic>.rules.ts`, plus pure helpers like `books/dedupe.ts` and `books/isbn.ts` | Pure functions with no I/O, for example status transitions. Unit-tested exhaustively. | enums, errors | anything with I/O |
| **Model** | `<entity>.model.ts` | Data access only: Prisma queries that return records. Every per-user query filters by `userId`. Each function takes an optional `db: Db = prisma` last argument so services can pass a transaction. Translates Prisma-specific errors into plain results (for example `createUserBook` returns `null` on a unique-key conflict). Inside a transaction, use `skipDuplicates` rather than catching a unique-key error, which would abort the transaction. | `@/server/db`, Prisma types and enums | services, controllers, `next/*` |

Other rules:

- **Pages** (Server Components) are presentation. They call `requireUser()` from the guard, then **services for reads**; every **mutation goes through a controller** (server action or route handler). Pages and client components never import models or `@/server/db`.
- **The app-wide books context** (`components/contexts/BooksContext.tsx`, mounted in the `(app)` layout) is the one exception to "services for reads": it holds the user and loads the current shelf on the client through the `loadShelf` server action. Client components read it with `useBooksContext()`, and call `refresh()` after a change. Client code imports only types from services.
- **Only the shelf is in the URL** (`?shelf=`, built with `shelfPath`). The search, filters, sort, page and page size live in the books context: change them with `showShelf(view)`, or `prepareShelf(view)` before a `Link` to the shelf. Never put them back in the address (the user wants a reload to start clear); `shelfHref` is only the view's key and `loadShelf`'s parameters.
- **Anything exported from a `"use server"` file is a public endpoint.** Only put server actions in `*.controller.ts`, and make each one authenticate and validate. Shared request helpers belong in the guard, not in a controller.
- **Errors:** services throw subclasses of `DomainError` (`NotFoundError`, `ValidationError`, `UnauthorizedError`, or module-specific ones such as `InvalidTransitionError extends ValidationError`). Controllers catch `DomainError` and show its message; anything else is a bug and is rethrown.
- **A new feature** gets a folder in `src/server/<module>/` with `<entity>.model.ts`, `<module>.service.ts`, `<module>.controller.ts` (when it has mutations), `*.rules.ts` for pure logic. Its tests go in `src/server/tests/<module>/` (see "Directory layout" below), not in the module folder.
- **Biome enforces these boundaries** (the `noRestrictedImports` overrides in `inkwell/biome.json`). Don't disable those rules; restructure instead.

## Directory layout (rule)

Follow this arrangement for all backend code and tests:

```
inkwell/src/
├── app/                      # Next.js routes: pages, layouts, route handlers (controllers for HTTP)
├── components/               # Client components, in PascalCase (AddBookForm.tsx)
│   ├── common/               # shared by more than one page: fields (TextField, PartialDateField…), BookCover
│   ├── contexts/             # every React context with its provider (BooksContext.tsx)
│   ├── layout/, pages/       # the app shell, and one folder per page
│   ├── tests/<folder>/       # component tests, by the folder of the file tested (tests/common/TextField.test.tsx; tests/hooks and tests/lib for those)
│   └── ui/                   # shadcn components: vendored, not linted, don't edit by hand
├── hooks/                    # every React hook, one use-<name>.ts per topic
├── config/                   # Firebase client and Admin SDK setup
├── lib/                      # client files with only logic (date-input.ts), and shadcn's utils.ts
├── types/                    # every named type, one <module>.type.ts per module
├── proxy.ts
├── generated/prisma/         # Prisma client (generated, gitignored)
└── server/
    ├── db.ts                 # Prisma singleton, Db/Tx types, transaction()
    ├── errors.ts             # DomainError and its subclasses
    ├── <module>/             # One folder per feature: auth, books, library, …
    │   ├── <entity>.model.ts
    │   ├── <module>.service.ts
    │   ├── <module>.controller.ts   # server actions, only when the module has mutations
    │   ├── <topic>.rules.ts         # pure logic
    │   ├── <name>.schema.ts         # zod input validation (never in a "use server" file)
    │   └── (auth only) auth.guard.ts
    └── tests/                # ALL backend tests, one folder per module
        ├── <module>/<file-under-test>.test.ts   # e.g. library/library.service.test.ts
        ├── prisma/                              # tests of prisma/migrations
        ├── fixtures/                            # recorded provider responses
        └── stubs/                               # test-only module stand-ins (e.g. server-only.ts)
```

- **Every test file goes in `src/server/tests/<module>/`,** the same folder name as the file it tests (`src/server/library/status.rules.ts` → `tests/library/status.rules.test.ts`), and is named after it. A route handler's test goes in its module's folder (`books-search.route.test.ts` in `tests/books/`). Module folders contain no tests.
- **Tests import the code under test, and `vi.mock` it, through the `@/server/<module>/<file>` alias,** never by relative path. The alias resolves to the same file the service imports, so `vi.mock("@/server/library/library.model")` replaces it for `library.service.ts` too.
- **Component tests go in `src/components/tests/<folder>/`,** by the folder of the file tested (`components/pages/books/new/X.tsx` → `components/tests/pages/books/new/X.test.tsx`, `lib/date-input.ts` → `components/tests/lib/date-input.test.ts`, `hooks/use-mobile.ts` → `components/tests/hooks/use-mobile.test.tsx`). Import through `@/components/…`, `@/lib/…` and `@/hooks/…`.
- **A component used by more than one page goes in `components/common/`;** one used by a single page stays in that page's folder.
- Test-only stand-ins live in `src/server/tests/stubs/` and are wired up in `inkwell/vitest.config.ts`.

## Next.js 16 rules

- The `node_modules/next/dist/docs/` docs are authoritative; your training data is out of date. Read the relevant guide before writing Next-specific code (see `inkwell/AGENTS.md`).
- Use `proxy.ts`, never `middleware.ts`. The proxy only runs optimistic checks and never touches the database.
- `cookies()`, `headers()`, `params` and `searchParams` are async: always `await` them.
- Prefer Server Components, with Server Actions for mutations. Use `"use client"` only for interactivity.
- Put `import "server-only"` in any module that touches secrets, the Admin SDK, or the database from app code. **Exception:** `src/server/db.ts` must stay importable by the seed script, so don't add it there.

## Auth and data security rules

- **Every page, server action and route handler verifies the user itself.** Use `requireUser()` (pages and actions) or `getRequestUser(request)` (route handlers, which accept a Bearer API token or the session cookie), both from `src/server/auth/auth.guard.ts`. Never rely on the proxy for security.
- **Every query on per-user data filters by `userId`,** and service and model functions take `userId` as their first argument. Use `updateMany`/`deleteMany` with `{ id, userId }` so one user can't touch another's rows.
- **Shared catalog vs. per-user data:** `Book`, `Genre` and `Trope` are shared. Status, formats, sessions, reviews and goals belong in per-user tables (Phase 2b onward). Never put per-user state on `Book`.
- **Scraped text can arrive HTML-encoded** (Amazon sends `&amp;`). Decode it once on the server, before the dedupe key and author search are computed.
- **Validate every input from the client or the extension** (types, lengths, ranges). Treat titles, authors and every other scraped field as untrusted.
- **Redirect targets** must be relative paths (see `safeRedirectPath` in `src/server/auth/auth.controller.ts`).
- **API tokens** are stored only as SHA-256 hashes and shown once. Never log or return them afterwards.
- **Regexes that run on untrusted text must not backtrack badly** (no `[^)]*\)`-style patterns that can rescan). SonarQube flags these.

## Secrets and environment

- Real values live in `inkwell/.env.local`; `inkwell/.env` holds only `DATABASE_URL`. The browser tests' variables are in the committed `inkwell/.env.test` (no secrets) and the gitignored `.env.test.local`. **Never print, copy, or commit their values.** If you need to know what's configured, list the variable names only.
- Don't edit `.env.local`. Tell the user which variables to add, and document new ones with placeholders in `inkwell/.env.example`, which is the only env file that gets committed.
- `NEXT_PUBLIC_*` variables are shipped to the browser. Use the prefix only for genuinely public values (the Firebase web config). Server secrets (`FIREBASE_PRIVATE_KEY`, `DATABASE_URL`, and `ANTHROPIC_API_KEY` from Phase 5) must never have it.
- The Next dev server logs server-action arguments, including the sign-in ID token. Don't paste those logs anywhere public.

## Database and Prisma 7 rules

- The connection URL belongs in `prisma.config.ts`, not in `schema.prisma`. At runtime, `DATABASE_URL` (Supabase's pooled connection) is used; migrations use `DIRECT_URL` when it's set.
- `PrismaClient` requires the driver adapter. The singleton lives in `@/server/db` and only models may use it; never call `new PrismaClient()` anywhere else.
- **Migrations are additive from now on.** Change `schema.prisma`, then create a new migration (`npx prisma migrate dev --name <change>`). If there's no interactive terminal, write `migration.sql` with `prisma migrate diff`. Never edit a migration that has already been applied.
- **Every new table gets row-level security in the same migration** (`ALTER TABLE "<Name>" ENABLE ROW LEVEL SECURITY;`, no policies). Otherwise Supabase's Data API exposes it to anyone with the anon key. Prisma connects as the owner, which RLS doesn't apply to. Never add `FORCE ROW LEVEL SECURITY` or turn RLS off. `migrations-rls.test.ts` checks this.
- After a schema change, run `npx prisma generate`. The generated client lives in `src/generated/prisma` and is gitignored.
- The seed must stay idempotent (upsert by unique name). To run it: `npx prisma db seed`.
- Store dates as UTC; reading-log and goal dates are calendar dates.

## Code style and quality

- **Types live in `src/types/` (rule).** Every named `type` and `interface` is declared in `src/types/<module>.type.ts` (or `.tsx`) and imported from there with `import type`; never declare one next to the code that uses it, exported or not. That includes types derived from code (`z.infer<…>`, `ReturnType<typeof …>`, `(typeof X)[number]`): import the value with `import type` in the types file. Exceptions: inline props (`Readonly<{ book: ShelfBook }>`), helper types local to a test file, the generated Prisma client, and shadcn's vendored `components/ui/`. A name must be unique across `src/types/`, so give file-local names a specific one (`AddBookTab`, not `Tab`).
- **Hooks live in `src/hooks/` (rule).** Every custom React hook goes in `src/hooks/use-<name>.ts` and is imported as `@/hooks/…`; never declare one in a component's file, exported or not. Exception: shadcn's vendored `components/ui/`.
- **Contexts live in `src/components/contexts/` (rule).** Every React context goes in `<Name>Context.tsx` there, with its provider, and the hook that reads it goes in `src/hooks/` (`use-books-context.ts`, `use-shelf-selection.ts`, `use-topics.ts`). Never declare one beside the component that uses it. Exception: shadcn's vendored `components/ui/`.
- **Logic lives in `src/lib/` (rule).** A client file that only handles logic (no component, no hook: text, dates, DOM helpers, label lists) goes in `src/lib/<name>.ts` (`.tsx` when a list holds icons, as `formats.tsx` does) and is imported as `@/lib/…`, never beside the component that uses it. Backend logic stays in its module in `src/server/` (`*.rules.ts`).
- **Every book add and edit uses `AddBookForm` (rule).** `components/pages/books/new/AddBookForm.tsx` is the only form for adding or editing a book: `/books/new` (no tabs: `lookups` puts the ISBN lookup and scanning in its ISBN field and the search in its title field) and the shelf's edit dialog. Configure it with its props (`book` to fill it, `canEdit` to lock the catalog's title, subtitle and ISBN, `submit`, `hidden`, `editing`, `formId`, `addFormatsOnly`, `header`, `lookups`) rather than building another form; if it can't do something a new screen needs, extend it. **One exception** (asked by the user, 2026-11-28): the book page's "Edit read dates" dialog (`components/pages/books/details/EditReadsDialog.tsx`, `library.controller.editBookReads`, `read-dates.schema.ts`) edits every read's dates; AddBookForm still edits the book and its latest read.
- **Match the surrounding code:** TypeScript, two-space indentation, double quotes, named exports for helpers and default exports for pages and components. Mobile-first layouts.
- **`components/ui/sidebar.tsx` is edited by hand** (Phase 8b): `Sidebar` renders a `<nav>` named by its `aria-label`. Re-apply it if `npx shadcn add sidebar` ever overwrites the file.
- **UI uses shadcn (`base-nova`, on Base UI).** Use `src/components/ui/` rather than raw `<button>` and `<input>`, and theme tokens (`text-muted-foreground`, `border`) rather than colors like `zinc-500`. Add components with `npx shadcn add <name>`.
- **`components/ui/button.tsx` is edited by hand** (Phase 11n1): the `destructive` variant has `dark:text-foreground`, since red on pale red is under 4.5:1. Re-apply it if `npx shadcn add button` ever overwrites the file.
- **Toasts are shown by `components/layout/Toasts.tsx`,** not shadcn's `Toaster`: it names those that have only a description, which would otherwise be dialogs with no name.
- **Keyboard focus outside `components/ui` uses the `focus-ring` utility** (`app/globals.css`): a solid 2px gold ring, with `focus-visible:ring-inset` where an outer ring would be clipped. Don't hand-roll `outline-none focus-visible:ring-…`. The shelf panel alone uses `focus-ring-soft` (1px, offset, full colour), since it only takes focus to keep the reader's place.
- **Base UI checkboxes keep their own state,** so React's automatic form reset doesn't clear them. See how `AddBookForm` remounts the form.
- **Comments are sparse and explain *why*,** not what.
- **Keep pure logic in `*.rules.ts` (or pure helpers like `dedupe.ts`)** so it can be unit-tested without Prisma. Tests follow the "Directory layout" section above: rules are tested directly, services with their model mocked (`vi.mock("@/server/<module>/<entity>.model")`), and models with a recording fake of Prisma that asserts every query is scoped by `userId`.
- **The user runs SonarQube/SonarLint.** Write code that passes the "Sonar way" profile:
  - Mark component props `Readonly<…>`.
  - No non-null assertions (`!`).
  - Use `replaceAll` rather than `replace` with a `/g` regex.
  - Use `String.raw` for backslash-heavy strings, except in the proxy `matcher`, which must be a plain string literal.
  - Use `globalThis` rather than `window`.
  - Use top-level `await` rather than `.then` chains in scripts.
  - Use a single boolean `return` rather than `if (x) return true; return false`.
  - Avoid super-linear regexes.
- **Biome is the linter** (`npm run lint` runs `biome lint`, config in `inkwell/biome.json`). There is no ESLint in this project. Biome's formatter is turned off for now, so don't reformat files in bulk.
- **`inkwell/package.json` has `"type": "module"`,** so scripts are ESM.

## Dependencies

- **Node 26** (`engines: 26.x`, `.nvmrc`, CI and Vercel), since 2026-11-22.
- Use npm, run from `inkwell/`. npm here blocks dependency install scripts; `prisma generate` runs from the package's own `postinstall` and `build` scripts.
- **Don't remove the `overrides` in `package.json`.** They patch vulnerable transitive dependencies that upstream hasn't fixed yet. Re-check them with `npm audit` when upgrading.
- `npm audit` reports 11 moderate findings, **all through `firebase-tools`** (dev-only, the Firebase emulator for the browser tests), as of 2026-12-19 (`glob`, `minimatch`, `@opentelemetry/core`, `archiver`, …), which `firebase-tools` 15.40.0 fixes (upgrade from 2026-12-28, once it's two weeks old). CI fails on high findings. Anything else is new and needs looking at. `shadcn` 4.24.1 moved to `ts-morph` 28, so its findings are gone (the dismissed `minimatch` GitHub alert, GHSA-g3hv-75wg-m249, can be closed).
- **To update without pulling releases under two weeks old,** use `npm install --before=<date two weeks ago>` (or `npm update --before=…`); a plain `npm audit fix` or install brings the latest transitive versions.
- **Two exact-version overrides were added on 2026-11-21 (Phase 5.0),** pinned exactly because the next releases weren't two weeks old yet:
  - `effect` 3.22.4: fixes a ReDoS (GHSA-7589-6fvf-x4pw) in the copy that `prisma` → `@prisma/config` pins at 3.20.0. Drop it once Prisma ships a fixed `@prisma/config`.
  - `fast-xml-parser` 5.12.1 (raised from 5.12.0 on 2026-12-19): fixes GHSA-474x-hrwr-fgx4 and GHSA-7cfw-w2rf-f3jc, through `firebase-admin` → `@google-cloud/storage`.
- **`vite` 8.3.7 (exact, 2026-12-19)** fixes GHSA-p4f5-76q4-ffq7 in the 8.3.4 that `vitest` brings (dev-only). Pinned because 8.4.x wasn't two weeks old; drop it once `vitest`'s range resolves to a fixed release that is.
- **`tar` 8.1.9 (exact, raised from 8.1.2 on 2026-12-31)** fixes the high `tar` 7 and early `tar` 8 findings (GHSA-25mm-r35j-6hgm, GHSA-qxp6-2fh7-hvwj and others) that failed CI's `npm audit --audit-level=high`. `firebase-tools` asks for `^7.5.21` but only loads it for App Hosting deploys (`lib/deploy/apphosting/util.js`), never for the emulator, and tar 8 still ships CommonJS. Drop it once `firebase-tools` depends on tar 8.
- **`mysql2` 3.26.6 (exact, 2026-12-26)** fixes GHSA-f763-mv98-7rv9 (high) in the copy that `prisma` pins, which failed CI's audit. Only the Prisma CLI has it; the app uses `pg`. Drop it once `prisma` ships a fixed one.
- **`uuid` ^11.1.1 (2026-11-22)** fixes GHSA-w5hq-g745-h8pq in the 9.0.1 that `firebase-tools` → `gaxios` brings (dev-only; gaxios only calls `v4`). Drop it once `gaxios` moves past uuid 9.
- Never run `npm audit fix --force` without asking: it can silently downgrade packages. It once replaced ESLint 9 with 4.0.0 and broke linting, and today it would downgrade Prisma 7 to 6.12.
- zod is approved for input validation (Phase 3), a direct dependency (`^4.6.7`) since Phase 6h.
- **Knip** 6.44.2 (Phase 6h) finds unused files, exports and dependencies: `npm run knip`, also in CI. Don't export what only its own file uses. Config and the reason for each ignore are in `inkwell/knip.jsonc`.
- `@anthropic-ai/sdk` 1.6.0 is approved for AI enrichment (Phase 5b2). The client lives in `src/config/anthropic.ts`.
- `husky` 9.1.7 and `@commitlint/cli` / `@commitlint/config-conventional` 21.2.4 are approved (Phase 6c). Commit messages must pass commitlint (conventional commits, header at most 100 characters); `pre-commit` runs `biome lint --staged`.
- `axe-core` 4.14.0 (exact) is approved for accessibility checks (Phase 8a): component tests call `expectAccessible()` from `components/tests/a11y.ts`.
- `@playwright/test` 1.65.0, `@axe-core/playwright` 4.14.0, `playwright-core` 1.65.0 and `firebase-tools` 15.35.0 (all exact, dev-only) are approved for the browser accessibility tests (Phase 8b, `npm run test:a11y`, `e2e/`). They sign in through the Firebase Auth emulator; never set `FIREBASE_AUTH_EMULATOR_HOST` or `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST` outside `inkwell/.env.test` (read by `e2e/env.ts`). `.env.test` is committed, so it holds only placeholders and fakes; this machine's values go in the gitignored `.env.test.local`. `firebase-tools` brings 10 moderate dev-only `npm audit` findings.
- `embla-carousel-react` 8.6.0 (exact) is approved for the dashboard's books (Phase 9a1), through shadcn's `ui/carousel.tsx`.
- `recharts` 3.11.3 (exact) is approved for charts (Phase 9b5), through shadcn's `ui/chart.tsx`. `npx shadcn add chart` would put 3.8.0 back and add an unused `card.tsx`.
- `react-day-picker` 10.0.2 (exact) is approved for the date picker (Phase 8.2g), through shadcn's `ui/calendar.tsx`.
- `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` and `@tiptap/extension-highlight` 3.35.2 (all exact, the same version) are approved for the review text (11.2c), only through `components/common/RichTextEditor.tsx`.
- `modern-screenshot` 4.7.0 (exact) is approved for drawing the journal's pages as images (F10). It can't read an SVG with filters written inside the CSS: use a file. It also loses `background-size` when an element has several backgrounds: use one gradient. Check changes to it in Safari as well as Chrome: they draw pages differently.
- `barcode-detector` (on `zxing-wasm`) is approved for barcode scanning (Phase 4d); load it only where the browser lacks `BarcodeDetector`.
- **TypeScript 7** (2026-11-22) has no JS compiler API, so `oxc-parser` 0.156.0 (exact, dev-only, also pulled in by knip) is approved for tests that read source: `endpoints-auth.test.ts` parses with it.
- Ask before adding significant dependencies, and pin to an exact or caret version of a release at least two weeks old.

## Domain rules (keep these consistent)

- **Dedupe order:** ASIN → ISBN-13 (convert ISBN-10 with `toIsbn13`) → `dedupeKey`, which is the normalized title plus every author's surname, sorted so author order doesn't matter. Re-importing a book only ever adds a format; it never overwrites a user's status, dates or list order.
- **Genres and tropes** come only from the curated lists in `assets/lists/`. Each trope lists its genres there; the seed syncs them into `GenreTrope`, which the shelf filter uses to show a genre's tropes. The AI picks from these lists; `source: AI | USER` records who attached each one, and AI updates must never overwrite `USER` rows.
- **Book details and the book's journal are separate** (2026-12-26): the book's page shows the number of reads and their dates, and no other journal information (progress, days read, tracking).
- **Goal progress** is always computed, never stored. So is how much was read in a day (`journal/progress.rules.readingDays`), from the positions in `ReadingSession`, which are percentages only: pages and times are converted in the backend, never stored. `UserBook.trackBy` only remembers which way the reader tracks a book. The reading streak is computed from the same days (`stats/stats.rules.ts`).
- **Two different dates:** `UserBook.addedAt` is when a book was added to Inkwell, and it orders the shelves. `UserBook.acquiredAt` (Phase 3f) is when the reader got it. Never put one in the other.
- **Provider records fill a catalog book's blanks, never more:** an add by search or ISBN whose record matches a catalog book fills that book's blank authors, subtitle, cover, pages, year and provider id (`books/catalog-blanks.rules.ts`). It never overwrites a set detail, never changes the title, never touches private books. Manual adds and imports never write to a matched catalog book.
- **A reader's own details override the catalog's:** `UserBook.pageCount`, `authors`, `coverUrl` and `publisher` hold what a reader edited, and empty means the catalog's value is used. Genre, trope and tags (Phase 5b6) use `genreEdited` / `tropeEdited` / `tagsEdited` instead, so a reader can also remove one (`library/book-topics.rules.ts`). Show the reader's value first; dedupe only ever uses `Book`.
- **Editions (F8):** a reader's book is one `UserBook` with one status and one set of reads, however many editions it has. `UserBook.bookId` is the main edition, and `BookEdition` has a row for each edition only once there's more than one or the reader set a language. `UserBook.formats` is always the formats of all of them: **change formats only through `library.service` or `editions.service`,** which keep the two in step. A catalog book is in at most one of a reader's entries, so look one up with `findUserBookByBookId`, which knows every edition.
- **Private books:** a `Book` with `ownerId` set (a personal document from Amazon's Docs tab) belongs to that user alone. A document that matches a shared catalog book (by the reader's library, then their own documents, then the catalog's dedupe key) uses the shared book; only an unmatched one becomes private. The other way round (Phase 8.3b), a book added by ISBN, scan or search replaces the reader's own matching document (`library/document-match.rules.ts`): a sure match without asking, a close one only when they say so. Any lookup that matches books for a library must exclude other users' private books, and they are sent to the AI enrichment only when their owner asks ("Enrich with AI", Phase 8.2e): one document at once (`enrichment.service.enrichLibraryBook`) or a selection as a Message Batch owned by them (`submitLibraryBooksBatch`, `EnrichmentBatch.ownerId`); never automatically or by the backlog job. The same action covers shared books the automatic enrichment missed or gave up on (Phase 8.2l); a batch is all shared books or all one reader's documents, never mixed.
- **There are five lists, and the list is the status:** Wishlist, TBR, Reading, Finished and DNF are views of `UserBook.status`. Don't store lists separately. The "Owned" shelf (Phase 3g, `?shelf=owned`) isn't a sixth list: it's a cross-list view of every book with a format, whatever its status, and never a target for moves. `SHELVES` stays the five lists; `SHELF_TABS` adds Owned.
- **Formats are a detail of the book, not a list:** `UserBook.formats` holds any of ebook, physical and audiobook, and empty means not owned. A `WISHLIST` book becomes `TO_READ` as soon as it gets a format, and a `TO_READ` book with no formats left becomes `WISHLIST`. Other statuses don't change.
- **A book can be read more than once** (`ReadThrough`, Phase 3a), and earlier reads are never erased. Read dates are optional: a bulk move records none rather than inventing them. A single move to DNF records the reader's calendar day as the DNF read's end (2026-11-28); picking a DNF book up again opens a new read.
- **AI** uses the Claude API from server-only code (Phase 5). Enrichment runs once per catalog `Book`, and Message Batches are used for large imports.
