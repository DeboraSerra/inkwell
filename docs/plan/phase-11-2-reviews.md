# Phase 11.2 — Book reviews

[← Plan overview](README.md) · [Phase 11](phase-11-journal.md)

⏳ Not started. These were steps 11j, 11k2 and 11l of Phase 11 until 2026-12-28 (11j is now the DNF graveyard), when the user put the reading list (11k) before the reviews. Done after Phase 11, one step at a time. "How every substep works" there applies here too.

A page for each finished read, first showing what Inkwell knows, then what the reader writes. Questions 1 and 2 first. Written here as one review per read, as recommended.

Reviews are private: only their reader sees them, and they're never sent to the AI.

**In three parts:** the review itself (11.2a–11.2h), its collage (11.2i–11.2l), and the reader's own photos in it (11.2m–11.2o) and on the notebook's cover (11.2p).

**Collages:** a space on the review page to decorate, as the user does on paper. Decorations first; own photos from 11.2m.

**Own photos:** photos need a file storage, which is a new service with a cost and privacy changes. To be confirmed with the user before 11.2m; without them, the reviews are done at 11.2l.

## 11.2a — The review page ✅ built (2027-01-01)

- **Build:** `/journal/<year>/reviews/<read id>`: cover, title, authors, genre, year, pages or audiobook length, format, and start and end dates.
- **Data:** a new `getReview(userId, readId)` in `server/reviews/`, with the reader's values first. The year in the address must be the one the read ended in; otherwise it goes to the right one.
- **In the notebook:** the year's reviews are its pages, in the order the books were finished, and those finished on the same day in the order they were started (2027-01-01, in the reading list and the graveyard too). The section's first page is the year's first review.
- **Dates** as the book's page writes them (`read-label.rules`), partial ones too.
- **Tests:** another reader's read is "not found", missing details, a reread with its own dates, and moving between reviews.
- **Done when:** every read finished in the year has its page.
- **Look** (chosen by the user from pictures of paper journals): a small cover beside ruled lines, a circle filled in for the format, then a "Quotes" box and a "Thoughts" one under it, empty until 11.2d and 11.2c. Each detail is on one line, the title too. No drawings on it: the reader decorates it from 11.2i.
- **Outcome:** `src/server/reviews/`, `components/pages/journal/reviews/ReviewPage.tsx`, and `JournalSection.reviews`, whose pages have the read in their address instead of a number.
  - `getReviews(userId, readIds, year)` reads the reviews of the pages nearby together, instead of a `getReview` for each.
  - `/journal/<year>/reviews` goes to the year's first review, and only has a page of its own in a year with no finished books.
  - Dates are the reading list's short ones ("3 Mar", "28 Dec 25"), to fit side by side on a phone. What isn't known is left blank.
  - The formats filled in are those read (11.2b2). The length is the audiobook's when that's the only format.
  - Each is numbered beside the year, and the buttons that turn pages say "Page 2" instead of the book's title (asked by the user, 2027-01-01).
  - Each review is also in "Save pages as images", and the section has its switch in the journal's settings.
  - No migration. The browser test in `e2e/journal.spec.ts` is written but not run.

## 11.2b — The ratings ✅ built (2027-01-01)

Settled with the user on 2027-01-01, with a picture of the rating system in their paper journal:

- **Stars:** five, with halves. "Help me choose" asks the questions of their journal one at a time (liked all of it, would reread, would recommend, liked some of it, should have stopped) and fills in 1 to 5 stars, which can still be changed. Its "Did I finish it?" is left out, as only finished books are rated.
- **Spice:** 0 to 5 whole chili peppers, each with what it means in their journal. 0 is no spice, which isn't the same as not given. Only on the reviews where the reader adds it.
- **Where given:** on the review, by pressing the stars under the cover, and right after a book is marked as finished, where it can be skipped.
- **Outcome:** `Review` (one per read, `rating` from 1 to 10, `spice` from 0 to 5, either can be empty), `reviews.controller.saveRatings`, and `components/common/Rating/`. The questions are in `lib/rating-guide.ts` and the words in `lib/rating-words.ts`.
  - The stars under the cover are too small for halves, so they open a dialog, where nothing is saved until "Save". The questions and the peppers' table each open in a second dialog over it (asked by the user).
  - After finishing, the dialog is opened by `RatingOfferContext` in the app's layout: from a book's menu, its edit form and "Mark as finished" on the dashboard. Not after a bulk move, or adding a book already finished.
  - A read with no finish date can be rated when it's finished, but it has no review page to change it on until it has a date.
  - `/privacy` has the ratings.
  - Supabase needs the migration `20270101130000_add_reviews` before the next deploy.

## 11.2b2 — The format read ✅ built (2027-01-01)

Was part of 11.2b.

Asked by the user on 2026-12-28, for the year in numbers (11i2).

- **Build:** which formats the book was read in, on the review: any of ebook, physical and audiobook, more than one when it was read in several. Starts with the format the book is owned in when there's only one.
- **Data:** `Review.formatsRead`, empty until it's known.
- **Every statistic of what was read uses the format read** (asked by the user, 2026-12-29; for the year in numbers, 2026-12-28). They count the formats owned for now. Once a review has the formats read, the read counts in each of those instead, and in the formats owned only when it's empty. One rule for all of them, in a pure helper, never written again in each:
  - **The dashboard's books by format:** `stats.model.listFinishedFormats`, `stats.service.getFormatBreakdown`.
  - **The year in numbers** (11i2), its Ebooks, Audio and Physical columns: `listNumberedReads`, `getYearNumbers`.
  - **Then vs now** (11i6), its formats: `listComparedReads`, `getThenVsNow`.
  - **The reading list's format icon** (F14), once built: `reading-list.model.listReadsFinished`.
  - Any statistic added before this step. Search `src/server/` for `formats` when it starts.
- **What stays with the formats owned,** since it's about the books and not the reads: the books added each year (11i3), the TBR tracker, the shelves, the Librarian and how progress is tracked.
- **Changing the format read** on a review updates all of them, past years too.
- **Tests:** one format, two, none, and one the reader doesn't own (a borrowed copy), in each of the statistics, and a reread in another format counting in its own.
- **Done when:** a book owned in two formats and read in one counts once, and the dashboard, the year in numbers and then vs now show the same numbers for the same year.
- **Outcome (2027-01-01):** ✅ `Review.formatsRead`, saved with the ratings (`reviews.controller.saveRatings`).
  - **The one rule** is `reviews/formats-read.rules.countedFormats`: the formats read, or those owned until the reader says. The dashboard's formats, the year in numbers, then vs now, the reading list's icons and the bingo's format squares (question 4) use it.
  - **On the review,** the format icons are dark, and first, only for what's known: those chosen, or the only one owned. The others are faded, all of them for a book owned in several until the reader chooses (the look is the user's). Pressing them opens the ratings' dialog, which has the formats too.
  - **After finishing,** the dialog asks for the format only when the book is owned in several or in none (chosen by the user). With one, saving the rating keeps that one, so another bought later doesn't change it.
  - `EditionFormats` became `common/FormFields/FormatChoice.tsx`, shared by both. `/privacy` has the formats read.
  - Supabase needs the migration `20270101140000_add_review_formats_read` before the next deploy. ⏳ `npm run test:a11y` still to be run.

## 11.2c — The review text ✅ built (2027-01-01)

Settled with the user on 2027-01-01:

- **Reading a long one:** the "Thoughts" box shows the start, and a sheet of paper unfolds over the page with all of it. A page saved as an image only has what fits in the box.
- **Writing:** on that same large sheet, which fills a phone's screen above its keyboard.
- **Rich text, not plain** (asked by the user): bold, italic, underline, strikethrough, a highlighter in five colors (yellow, orange, pink, green and blue), one heading size, bulleted and numbered lists. shadcn has no editor of its own, so its toggle buttons are on Tiptap 3.35.2, chosen by the user.
- **Outcome:** `Review.body` (JSON), `reviews.controller.saveReviewText`, `reviews/Thoughts.tsx`, `ThoughtsSheet.tsx` and `WrittenText.tsx`, and `common/RichTextEditor.tsx`, which is loaded only when something is written.
  - What's saved is the editor's tree of nodes, never HTML. `review-text.schema.ts` takes only what the editor can write, up to 10,000 characters (formatting doesn't count). A new format needs adding to both, and to `WrittenText.tsx`.
  - Cancel, Escape, going back, a reload and closing the tab ask before losing unsaved text (`hooks/use-leave-warning.ts`). The notebook can't be turned under the sheet. Older browsers don't ask about going back.
  - A failed save keeps what was typed. **Not covered:** if the session has ended, saving goes to the sign-in page and the text is lost.
  - `/privacy` has the written reviews.
  - The browser test in `e2e/journal.spec.ts` is written but not run.
  - Supabase needs the migration `20270101150000_add_review_body` before the next deploy.

## 11.2d — Quotes

- **Build:** a section on the review page to add, edit and remove quotes, each with an optional page.
- **Data:** `Quote`: `readThroughId`, `text` up to 2,000 characters, `page` or empty, `createdAt`. Ordered by page, then by when they were added.
- **Removing** asks first, since it can't be undone.
- **Tests:** the order, a page over the book's length refused only when the length is known, an audiobook with no pages, and the limit of 100 quotes a read.
- **Done when:** three quotes can be added in a row without leaving the keyboard.

## 11.2d1 — Quotes on the dashboard

Asked by the user on 2026-12-31. Question 5 first.

- **Build:** a "Quotes" section on the dashboard with one saved quote, its book, author and page, and a button for another. It links to the book's page until the review has its link (11.2g).
- **Data:** nothing new. A service in `server/reviews/` picks from the reader's own quotes, with chance passed in, and never the same one twice in a row when there are others.
- **In the settings:** a new name in `SECTIONS` (`dashboard/sections.rules.ts`), so it can be hidden, and a place in `lib/dashboard-layout.ts` that leaves no gap. With no quotes, the section isn't there.
- **Long ones** (up to 2,000 characters) are cut with a way to read the rest, so the dashboard doesn't jump.
- **Private,** as the reviews are: only their reader sees them.
- **Tests:** none, one, many, a very long one, one with no page, a deleted one, another reader's never shown, the section hidden, the layout with and without it, 320px and axe.
- **Done when:** a quote saved on a review shows on the dashboard, and another can be read in one click.

## 11.2e — Year first published

- **Now:** `Book.publishedYear` is mixed: a book added by search has the year it was first published, one added by ISBN has its edition's.
- **Build:** `Book.firstPublishedYear` and the reader's own on `UserBook`, looked up from Open Library's work when a book is added, and edited in `AddBookForm`. The review shows the one chosen in question 2.
- **Books already there:** a one-time script fills in what Open Library knows, a few at a time to respect its limits, and never writes over a value.
- **Tests:** the lookup with recorded answers, blanks only, the reader's value first, and a year in the future refused.
- **Done when:** an old classic in a new edition shows the right year.
- **Next:** F23, the challenge of a book from every decade ([fixes](phase-11-fixes.md)), waits for this step.

## 11.2f — Original language

- **Build:** the same path as 11.2e: `Book.originalLanguage` and the reader's own, as a language code, shown by name.
- **Source:** Open Library often doesn't have it, so empty is normal and the reader picks it from a list in `AddBookForm`. The edition's own language is never taken as the original one.
- **Tests:** codes that don't exist refused, names shown, and an edition's language not used.
- **Done when:** it can be set in the form and shows on the review.

## 11.2g — Ways in

- **Build:** "Review" on the book's page for each finished read, showing its stars; and after marking a book as finished, a message with a link to its review. Never a form in the way.
- **From the earlier spreads:** the mosaic's squares (11f4) and the books of the month (11h2) link to the review instead of the book's page.
- **Where:** `books/details/ReadsTimeline.tsx`, `useBookActions`. This adds the rating to what the book's page shows, which `AGENTS.md` limits to the reads and their dates, so its rule is updated with the user's OK.
- **Then** `/privacy` lists ratings, reviews and quotes.
- **Tests:** each way in, from the other spreads too, a bulk move giving no link, and a finish with no known date.
- **Done when:** finishing a book leads to its review in one click, or can be ignored.

## 11.2h — From the reading list ✅

- **Build:** each line of the reading list (11k) shows its real stars, in place of the made-up ones it has had since 11k1 (`dummyRating` in `reading-list.rules.ts`, to remove, and `Stars.tsx`, to read out), and choosing it turns the notebook to that review, and Back returns to the same page with the focus on that line.
- **The whole line is the target,** with the title as the link's name.
- **Tests:** no stars yet, a line on a further page, Back, and the keyboard.
- **Done when:** the list can be read review by review, going back each time without losing the place.
- **Outcome (2027-01-01):** ✅ built, before 11.2b2 (asked by the user). Each line opens its review, with the read's real stars, or empty ones, said in words too. `dummyRating` is gone. Each review has a "Reading list" button (`BackToList`), to the card with its read (`reading-list.rules.cardOf`), and coming back any way gives the line the focus (`data-keeps-place`, `use-page-turn.ts`). With the reviews turned off (F39), a line opens the book's page as before, and with the reading list off there's no button. No migration. ⏳ `npm run test:a11y` still to be run.
- **From the journal's dropdowns (2027-01-01, asked by the user):** ✅ a finished book in any of them opens its review: the author and publisher drawers, the mosaic, Booktris, the challenges, the book of the month, the matrix, the series and the covers by month. A reread opens the last one of the year. TBR books, and those with no page count (whose page is where to add it), still open their own pages, as all do with the reviews turned off (`ReviewLinksContext`, `BookLink`'s `readId`).

## 11.2h1 — Authors and publishers by rating ✅ built (2027-01-01)

Asked by the user on 2026-12-31.

- **Build:** in the journal's author and publisher trackers (F33 and F27), those with the same number of books are ordered by the ratings of the reads counted there, best first, instead of by name. The number of books still comes first.
- **An author's or publisher's rating** is the average of their rated reads of that year (chosen by the user). Those with none rated go after the rated ones with as many books, and equal ones stay in order of name.
- **It also decides who gets a drawer,** since many have a single book: the best rated ones do, and the rest are in "Other", in the same order.
- **"No publisher"** keeps its place, just before "Other".
- **Where:** `groupByAuthor` (`authors/authors.rules.ts`), `groupByPublisher` (`publishers/publishers.rules.ts`), with the ratings read by their models, by `userId`. The rating isn't shown in the drawers.
- **Tests:** the number of books before the rating, a tie by rating, one with only some reads rated, none rated, a reread with two ratings, a book by two authors, and which are left for "Other".
- **Done when:** of two authors with one book each, the one whose book was rated higher comes first, and the same for publishers.
- **Outcome:** `books/drawer-books.rules.drawersInOrder`, used by both trackers. The finished books inside a drawer stay in order of title. No migration.

## 11.2i — The space and the cover

- **Build:** the space, with an Edit button, where the book's cover can be placed and moved.
- **Data:** `CollageItem`: its read, kind, place, width, angle, order and contents. Places are shares of the space (0 to 1), so it's the same collage on a phone and a laptop.
- **Moving:** by dragging, with the arrow keys, and with buttons, so dragging is never needed. While editing, a drag doesn't turn the page.
- **Saved** with Save, all at once, with the same warning as the review text before leaving.
- **Screen readers:** out of editing it's one picture with a text listing what's in it.
- **Tests:** places outside the space refused, each way of moving, the limit of 40 items, and Cancel.
- **Done when:** a cover placed on a laptop is in the same place on a phone.

## 11.2j — Size, angle and order

- **Build:** resizing, turning, bringing to front, sending to back, copying and removing the chosen item.
- **On a phone** by two fingers on an item, and by buttons everywhere.
- **Undo** for the last changes while editing.
- **Tests:** the smallest and largest sizes, angles past a full turn, the order after removing one, and undo at both ends.
- **Done when:** everything can be done with the keyboard alone.

## 11.2k — Quotes and papers

- **Build:** the read's quotes as pieces of paper, and colored or patterned papers to put behind things, with a short text of the reader's own on them.
- **A quote stays linked:** editing it on the review changes it here, and deleting it removes its piece, after saying so.
- **Text** wraps and shrinks to fit its paper, down to a readable size. Each paper's text color is checked for contrast.
- **Tests:** a very long quote, a deleted one, and the text list including the quotes.
- **Done when:** a quote can be placed on a paper in three clicks.

## 11.2l — Tape and stickers

- **Build:** a drawer with tape, stickers and stamps, grouped and named.
- **Where from:** drawn for the app as SVG, or with a license that allows it, listed in the repository. The user approves the set.
- **Colors** of some can be changed, among the notebook's own.
- **Loaded** only when the drawer opens, and only the ones used when it's just shown.
- **Tests:** every sticker has a name, an unknown one refused, and one later removed from the set not breaking a collage.
- **Done when:** the user can make one like their paper ones.

## 11.2m — The storage

- **Decide with the user:** Firebase Storage or Supabase Storage, both already used by the app for other things: their free limits, cost past them, and which side enforces who can open a file.
- **Build:** the adapter in `src/config/`, private by default, with a local or emulated one for tests. The user makes the bucket and adds the keys, and `.env.example` lists them.
- **The same choice** serves the profile picture upload in [Phase 15](phase-15-subscriptions.md).
- **Tests:** a file saved, read and deleted against the emulator, and no address that opens without permission.
- **Done when:** a test file can only be opened by its owner.

## 11.2n — Uploading safely

- **Build:** an upload route for one photo at a time, with progress and a clear refusal.
- **On the server:** the type is checked from the content and not the name (JPEG, PNG, WebP), the size is limited, and the picture is made again smaller, which removes the location and other hidden data. HEIC photos from iPhones need an answer: convert them, or say which types work.
- **Data:** `Photo`: reader, file, size and dates. A limit per reader and a rate limit (`consumeRateLimit`).
- **Tests:** a renamed file that isn't a picture, one too large, hidden location removed, the limits, and another reader's photo.
- **Done when:** a photo from the user's phone uploads with no location in the stored file.

## 11.2o — Photos in the collage

- **Build:** adding a photo from the drawer, on a phone also from the camera, and placing it like any other item.
- **A description** is asked for, optional, and used in the collage's text.
- **Deleting:** a photo no collage uses is deleted from the storage, also with its book and with the account. A daily check catches what was missed.
- **Then** `/privacy` says where photos are kept, for how long, and how to delete them.
- **Tests:** the same photo used twice, each way of deleting, a failed upload while editing, and Cancel after an upload.
- **Done when:** deleting a collage leaves nothing of it in the storage.

## 11.2p — An image on the cover

- **Needs** the uploads from 11.2m and 11.2n.
- **Asked by the user on 2026-12-27,** who chose to wait for uploads rather than use an image address.
- **Build:** on the cover's pencil (`journal/Cover.tsx`), choosing, changing and removing an image, seen on the cover before saving. Without one the cover stays as it is.
- **Data:** the photo on `Notebook`, uploaded as in 11.2n. Deleted from the storage when it's changed or removed, and with the account.
- **The message and year stay readable** over any picture, light or dark, with a panel behind them.
- **Tests:** Cancel after choosing one, removing it, a failed upload, and contrast over a white and a black picture.
- **Done when:** each year's notebook can have its own picture, on a phone and a laptop.

## 11.2q — Closing

- **Build:** `e2e/journal.spec.ts` with ratings, quotes and a collage in the test setup: every review page with axe, the keyboard and 320px.
- **On the user's phone:** a review, a collage and a photo.
- **Then** the plan, its README and `AGENTS.md` are updated, with the Supabase migrations to apply before the deploy, and the phase is closed.
- **Done when:** a finished book can be rated and reviewed, and is reached from the reading list, and all checks pass.
- **Next:** F25, the previous book challenge ([fixes](phase-11-fixes.md)), waits for this phase.

## Open questions

Asked before 11.2a.

1. ✅ One review per read, so a reread has its own. DNF books don't get one (answered 2027-01-01).
2. Half stars (answered 2027-01-01). Still open: is the year shown the one it was first published (recommended) or the edition's?
3. ✅ The rating system: see 11.2b (answered 2027-01-01).
4. ✅ The bingo's squares about formats go by the format read, so a card already filled can change (answered 2027-01-01).
5. **Quotes on the dashboard (11.2d1):** one at a time, the same all day, with a button for another (recommended), or a list of the latest? Do they follow the dashboard's year, or come from all of them (recommended)?
6. ✅ Authors and publishers by rating (11.2h1): the average of their rated reads (answered 2027-01-01).
7. ✅ The spice rating: see 11.2b (answered 2027-01-01). Whether it's shown anywhere besides the review is still open.
