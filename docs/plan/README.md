# Inkwell — Online Reading Journal: Plan

## Decisions

| Topic | Decision |
|---|---|
| Users | Built for you alone, but every piece of data belongs to a user, so more people can sign up later. No social features. Login with Firebase Auth. |
| Hosting | Vercel (Next.js) and Supabase Postgres, using Prisma |
| Extension import | The extension POSTs the scraped list directly to an authenticated API endpoint |
| Extension releases | One store release per batch of extension changes: a release step goes last, after every extension change the plan includes, since each submission waits for the store's review |
| Re-import | Sync: add new books, match existing ones (ASIN, then ISBN, then normalized title + author), and only ever add a format. Never overwrite your status, dates or list order |
| Lists | Five: **Wishlist, TBR, Reading, Finished, DNF**. The list is `UserBook.status`; lists are only views in the UI. A wishlist book moves to TBR as soon as it has a format |
| Formats | A multi-value detail of the book, not a list: ebook, physical and/or audiobook. Filterable on every list |
| Priority | **MVP first:** add books manually or by extension, move them between lists, and browse them with filters. Everything else follows |
| Adding books | MVP: manual form and the extension. Then: search Open Library / Google Books, and add by ISBN (typed, or scanned with the camera later) |
| Read history | A book can be read several times. Earlier reads are never erased. Bulk moves record no invented dates |
| Journal | After the MVP: reading log, book reviews, reading goals |
| Goals | Flexible (any time period, any metric). Default: books per year |
| AI | Claude API fills in genre, tropes, tags and length, choosing only from the curated genre and trope lists |

## Phases

0. [Phase 0 — Fix the security issues](phase-0-security.md) ✅ done
1. [Phase 1 — Foundation and auth](phase-1-foundation-auth.md) ✅ implemented (plus email and password sign-in)
2. [Phase 2 — Data model](phase-2-data-model.md) ✅ implemented (2c's shelves are removed by 3a)
   - [2a — Catalog](phase-2-data-model.md#phase-2a--catalog)
   - [2b — Library](phase-2-data-model.md#phase-2b--library)
   - [2c — Shelves](phase-2-data-model.md#phase-2c--shelves)
3. [Phase 3 — MVP: add books and browse them](phase-3-mvp.md) ✅ closed on 2026-11-15 (the Docs catalog change still needs a deploy)
   - 3a — Rework the model (formats, status as the list, read history) ✅ implemented
   - 3b — Add books manually ✅ implemented
   - 3c — Add books through the extension ✅ done, run on Amazon
   - 3d — Browse, filter and move books ✅ done, at `/books/shelves`
   - **Fix: moving to DNF ✅ built:** Wishlist, TBR and Finished books can now move to DNF; not yet clicked through signed in
   - **Fix: searching a shelf jumps back to TBR ✅ built:** search keeps the shelf and filters, and clearing the box removes `?q=`; browser check still to do signed in
   - **Fix: `&amp;` in imported titles ✅ built:** imports decode entities; the backfill fixed 5 titles locally and 41 on Supabase
   - **3e — Polish, before 4c:** ✅ show the account an import goes to (item 1); ✅ give the options page a favicon (item 2); ✅ redesign the options page (item 3); ✅ add a copy button for new API tokens (item 4, not yet clicked signed in); ✅ add a books-per-page select (5, 10, 20, 30, 50), default 10 on phones and 30 on desktop (item 5, not yet checked signed in); ✅ show the full title on hover (item 6); ✅ move to the next date part automatically (item 7); ✅ show read dates on shelf cards, with "+N" for earlier reads (item 8); ✅ add an audiobook length (item 9); ✅ add past reads from the dates area, with "latest" now by date (item 10); ✅ extension 2.2.0 built (item 11; screenshot retake and upload are the user's)
   - **3f — Purchase dates ✅ done:** column, parser, import, form field, and sorting by date added, purchase date, title, or last finished on Finished; extension 2.3.0 sends the date; deployed, uploaded and re-imported by the user on 2026-11-15
   - **Fix: re-importing Docs duplicates documents ✅ built:** the Docs import now matches the reader's own library first; `prisma/merge-duplicate-docs.ts` merges such pairs into the original entries, moved to the private book. The 88 on Supabase were merged by hand on 2026-11-15
   - **Change: a year alone shows in full ✅ (2026-11-15):** on shelf cards, a year-only date shows "2024", not "24"; dates with a month or day keep the two-digit year
   - **Change: documents reuse the shared catalog ✅ built (2026-11-15):** a Docs import uses a matching shared book; only an unmatched document becomes private
   - **3g — An "Owned" shelf ✅ done:** a tab with every book owned in any format, across TBR, Reading, Finished and DNF; a view of status and formats, not a sixth list
4. [Phase 4 — Search and ISBN](phase-4-adding-books.md) ✅ closed on 2026-11-15 ("Done when" 21 of 21; scanning checked on a laptop and a phone)
   - 4a — Metadata providers (Open Library, Google Books) ✅ done, plus the per-user rate limit
   - 4b — Add by ISBN ✅ done, at `/books/new`
   - 4c — Search by title or author ✅ done, at `/books/new` (Search tab), checked by the user (✅ follow-up built: the synopsis is saved after an add by search or ISBN)
   - 4d — Scan the barcode ✅ done (photo, decoded in the browser)
   - 4d follow-up — Live scanning ✅ done: "Scan live" reads the barcode from the camera's video, phone or laptop
5. [Phase 5 — AI enrichment (Claude API)](phase-5-ai-enrichment.md) ⏭️ next
   - 5.0 — Security updates before 5a: Next 16.4.3 → 16.4.5 (seven moderate advisories), an `effect` override for a new Prisma CLI finding, and the due `fast-xml-parser` update ✅ done (2026-11-21)
   - 5a — One add form: no tabs on `/books/new`, the search in the title field as a dropdown, and the ISBN lookup at the top of the form ⏭️ next
     - 5a1 — ISBN at the top of the form ✅ done (2026-11-21)
     - 5a2 — ISBN lookup and scanning inside the form (the ISBN tab goes) ✅ done (2026-11-21)
     - 5a3 — Search in the title field, as a dropdown (the Search tab goes) ✅ done (2026-11-21)
     - 5a4 — One form, no tabs, and the old tab components removed ✅ built (2026-11-21), to be checked in the app
   - 5b — AI enrichment ✅ built (2026-11-22), deploy pending
     - 5b1 — Synopsis for books added without a lookup ✅ built (2026-11-21)
     - 5b2 — The enrichment service (Haiku 5.5, structured output, curated lists only) ✅ built (2026-11-21)
     - 5b3 — Enrich single adds inline ✅ built (2026-11-21)
     - 5b4 — Imports and the backlog through Message Batches, collected by a cron route ✅ built (2026-11-22)
     - 5b5 — Show genres, tropes, tags and length ✅ built (2026-11-22), on shelf cards
     - 5b5a — Tell genre and trope apart from tags on cards ⏳ pending
     - 5b5b — Tooltips that work on phones ✅ built (2026-11-22)
     - 5b6 — Edit them ✅ built (2026-11-22)
     - 5b7 — Privacy policy and closing ✅ built (2026-11-22)
6. [Phase 6 — CI, code quality and missing tests](phase-6-ci-quality.md) 🚧 in progress: 6a missing tests, 6b coverage and 6c husky and commitlint ✅ built (2026-11-22); 6d GitHub Actions (checks, build, migrations, audit, commit messages, extension) ✅ passing on GitHub; 6e ruleset on `main`, secret scanning and Dependabot alerts ✅ set; 6i `.nvmrc`, 6j PR template and 6n `npm audit signatures`, 6p endpoint auth test, 6l gitleaks pre-commit, 6f Dependabot updates, 6h Knip, 6k CodeQL and 6o OpenSSF Scorecard (6.3/10) ✅ built
7. [Phase 7 — Shelf filter fixes](phase-7-shelf-filter-fixes.md) ✅ built (2026-11-22): 7a done, 7b–7d built; open questions answered: 40px filter targets on every screen size, unticking a genre clears its tropes, "no match" wording, only the reader's genres in the filter
8. [Phase 8 — Accessibility tests](phase-8-accessibility-tests.md) ✅ done (2026-11-22): axe in component tests, Playwright and axe on every page, in CI; keyboard, reflow, reduced-motion and extension checks; a manual pass in Chromium with its findings fixed. VoiceOver and Safari/iOS device checks left to the user
   - [8.2 — Fixes and small features](phase-8-2-fixes.md) ✅ closed (2026-12-19): 8.2a–8.2l built and checked; questions answered: read duration counting both days, scrolling tabs on phones, edition publisher, confirm-first dialogs, AI enrichment of private Amazon Docs on request, a public wishlist link, a date picker, the acquired date defaulting to today, sorting by the added date when no acquired date is known; planned (2026-12-19), questions answered: today's date when moving to Finished (8.2j), "Open details" in the book menu (8.2k), "Enrich with AI" for every book not enriched (8.2l)
   - [8.3 — Add-book fixes and wishlist hearts](phase-8-3-fixes.md) ✅ built (2026-12-26): the typed title lost on leaving the field (8.3a), a scanned book replacing the reader's own document (8.3b), hearts on the wishlist (8.3c)
9. [Phase 9 — Dashboard](phase-9-dashboard.md) ✅ closed (2026-12-26): 9.0 book details page ✅ built (2026-11-28); 9a currently reading and 9d extension guide ✅ built (2026-11-28); 9a1 reading progress ✅ built (2026-12-26, migration to apply); 9b1 year count and goal ✅ built (2026-12-26, migration to apply); 9b3 month calendar ✅ built (2026-12-26); 9b4 books by month ✅ built (2026-12-26); 9b5 by format ✅ built (2026-12-26); 9b6 by genre ✅ built (2026-12-26); 9b7 by author ✅ built (2026-12-26); 9b8 year picker and goals by year ✅ built (2026-12-26, migration to apply); 9g the Librarian page, which picks one TBR book by questions, at random or by dice (9g1 the page and the random pick, 9g2 the questions and 9g3 the dice, ✅ built, 2026-12-26)
10. [Phase 10 — Profile](phase-10-profile.md) ✅ closed (2026-12-27; two migrations to apply on Supabase before deploying): first, a new color for each loop of the goal circle (10.0a) ✅ built (2026-12-27) and the streak log starting with the books being read that day, in a calendar with only the reader's years (10.0b) ✅ built (2026-12-27), the total pages on the dashboard (10.0c) ✅ built (2026-12-27), and fixes for the reading streak on phones and the order of the books being read (10.0d) ✅ built (2026-12-27), and Debora's library from the backup loaded into the local reader2 (10.0e) ✅ done (2026-12-27); then edit the name, photo, birth date and timezone (not the email): the backend (10a) ✅ built (2026-12-27), the form (10b) ✅ built (2026-12-27); name and birth date, optional, when creating an account (10c) ✅ built (2026-12-27); reset the password from the profile (10d) ✅ built (2026-12-27); choose what the dashboard shows from the settings (10e) ✅ built (2026-12-27)
11. [Phase 11 — Journal](phase-11-journal.md) ✅ closed (2026-12-28; migrations and a first TBR count to run on Supabase when deploying, see 11n3): 11a, the notebook, 11b, recording the TBR, 11c, 11d and 11e1 ✅ built (2026-12-27), 11e2 ✅ built (2026-12-28), 11e3 dropped, 11f1 to 11f5, 11g, 11h ✅ built (2026-12-28; 11h6 and 11h8 dropped), 11i to 11k and 11n ✅ built (2026-12-28): a cream, dotted notebook for each year with pages that turn (11a); recording what enters and leaves the TBR (11b); then one finished spread at a time: TBR tracker (11c), series tracker (11d), reading tracker (11e), reading mosaic (11f), challenges (11g), book of the month, matrix and year (11h), statistics with "Then vs now" (11i), the DNF graveyard (11j), and reading list (11k); themes put off to Phase 14
   - [Fixes before going on](phase-11-fixes.md) ✅ built, not yet checked in a browser: the Finished shelf by year (F1) ✅ built (2026-12-28), daily percentages rounded down (F2) ✅ built (2026-12-28), the year's best streak on the calendar (F3) ✅ built (2026-12-28), "I read today" opening the progress form (F4) ✅ built (2026-12-28), time fields that move like the date fields (F5) ✅ built (2026-12-28), the calendar's days (F6) ✅ built (2026-12-28), and changes to the series tracker (F7) ✅ built (2026-12-28). Next round ⏳: replacing a book with another edition, or keeping several in one book (F8) ✅ built (2026-12-31), filters by book length and language (F9) ✅ built (2026-12-31), saving the journal's pages as images (F10) ✅ built (2026-12-31), one year open at a time in the sidebar (F11) ✅ built (2026-12-31), no matrix message on the book of the month (F12) ✅ built (2026-12-31), rows of 10 squares on the mosaic (F13) ✅ built (2026-12-31), the format's icon on the reading list (F14) ✅ built (2026-12-31), no message on an empty matrix (F15) ✅ built (2026-12-31), closing the notebook in one click (F16) ✅ built (2026-12-31), books by month with bars as long as their covers (F17) ✅ built (2026-12-31), the extension's guide in the settings (F18) ✅ built (2026-12-31), merging two books by hand (F19) ✅ built (2026-12-31), 12 random tropes on a trope card (F20) ❌ cancelled, new challenges: author (F21) ✅ built (2026-12-31), genre (F22) ✅ built (2026-12-31), decades (F23, after 11.2e), previous book (F25, after 11.2) and custom (F26) ✅ built (2026-12-31), then the game Bookopoly (F24), a publisher tracker in the journal (F27) ✅ built (2026-12-31), editing a saved percentage (F28), Booktris (F29) ✅ built (2026-12-31), the books on each card of the reading list (F30) ✅ built (2026-12-31), Portuguese titles in the challenges (F31) ✅ built (2026-12-31), an author tracker in the journal (F33) ✅ built (2026-12-31), then six more ⏳ (2027-01-01), with questions to answer: the year's records as an image (F34) ✅ built (2027-01-01), the reader's timezone everywhere (F35) ✅ built (2027-01-01), challenges on the dashboard (F36) ✅ built (2027-01-01), the Librarian favoring books for active challenges (F37) ✅ built (2027-01-01), physical books first in the challenges' suggestions (F38) ✅ built (2027-01-01), and turning off the journal's sections in the settings (F39) ✅ built (2027-01-01), the goals and the covers by month in the journal (F40) ✅ built (2027-01-01), and last, a public home page with public books and a journal example (F32) ✅ built (2027-01-01)
   - [11.2 — Book reviews](phase-11-2-reviews.md) 🚧 in progress: the review page (11.2a), its ratings, stars and spice (11.2b), and the way to it from the reading list and back (11.2h) ✅ built (2027-01-01), the format read (11.2b2) ✅ built (2027-01-01), the review text (11.2c) ✅ built (2027-01-01), and authors and publishers ordered by rating (11.2h1) ✅ built (2027-01-01); next the quotes (11.2d); the rest planned, open questions pending: the review with its rating and quotes, also shown on the dashboard (11.2a–11.2h), its collage (11.2i–11.2l), own photos in it and on the notebook's cover (11.2m–11.2p).
12. [Phase 12 — Quality and deploy](phase-12-quality-deploy.md)
   - Row-level security on every table (Supabase advisor, 2026-11-14) ✅ applied locally and on Supabase on 2026-11-21
13. [Phase 13 — Mobile API](phase-13-mobile-api.md) ⏳ planned, when a mobile app is: Firebase ID tokens in `getRequestUser`, a versioned JSON API (`/api/v1`) over the existing services, OpenAPI
14. [Phase 14 — Mobile app](phase-14-mobile-app.md) ⏳ planned, after Phase 13: native app or PWA to decide; sign-in, shelves, adding with camera scanning, journal, store release, and the notebook's themes (14f)
15. [Phase 15 — Paid subscriptions](phase-15-subscriptions.md) ⏳ idea: free plan limits (Amazon import pages, books, journal, lookups, API tokens) a Sonnet 5.5 retry of weak AI enrichment, for subscribers, and a profile picture upload
16. [Phase 16 — AI librarian](phase-16-ai-librarian.md) ⏳ planned (2026-12-19), open questions pending: a Claude assistant that knows the reader's library, for the user's own account only (a server-side allowlist)
11. [Later / nice to have](later.md)

## Architecture

The backend follows a model / service / controller layering under `inkwell/src/server/<module>/`. Biome enforces the boundaries. Every new phase builds its feature as a module in that structure. The rules are in [AGENTS.md](../../AGENTS.md#backend-architecture-model--service--controller).
