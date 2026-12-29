# Phase 14 — Mobile app

[← Plan overview](README.md)

⏳ Planned, not started. Added on 2026-11-21. Starts after [Phase 13](phase-13-mobile-api.md), and only on the `/api/v1` API it builds: the app never talks to the database or the services directly.

## Before this phase

- **Native app or PWA** (Phase 13's first open question). If a PWA is enough, this phase becomes making the web app installable: a manifest, icons, a service worker for the app shell, and checking every page on a phone.
- **Stack**, if native: recommended React Native with Expo. It's TypeScript and React like the web app, it runs on iOS and Android from one codebase, and Firebase Auth and the camera have maintained libraries. Needs your approval, as a new app and new dependencies.
- **Where it lives:** a new top-level folder (for example `mobile/`) next to `inkwell/` and `extension/`. Types the API returns are shared from `inkwell/src/types/` or generated from Phase 13's OpenAPI file, never copied by hand.

## Steps

### 14a — The app shell and sign-in

- Google sign-in (and email and password, as on the web) through Firebase, sending the ID token to `/api/v1` (Phase 14a). The token is kept in the device's secure storage, never in plain storage.
- Tabs matching the web app: Shelves, Add, Settings.
- **Done when:** a reader signs in on iOS and Android, sees their account from `GET /api/v1/me`, and signs out.

### 14b — Browse and move books

- The five lists and "Owned", with search, filters, sort and pagination, as on `/books/shelves`; covers through the same Open Library and Google Books URLs.
- Moving books between lists (with dates for Finished and DNF), changing formats, editing and removing, all through `/api/v1`.
- **Done when:** everything the shelves page does works in the app, and a change made in the app shows on the web and the other way round.

### 14c — Add books

- One add form like `/books/new`: the ISBN lookup at the top, the title search as you type, and adding by hand.
- **Barcode scanning with the phone camera,** using the platform's scanner rather than the browser one. It's the main reason to have an app.
- **Done when:** adding by ISBN, scan, search and by hand all work, and a book already in the library offers only "Add formats".

### 14d — Journal

- The Phase 11 features: reading sessions, reviews, goals and progress by format, built on its `/v1` routes.
- **Done when:** a reader can log a session and see goal progress in the app.

### 14e — Release

- App Store and Google Play listings, the privacy policy linked from both (kept true, as `/privacy` requires), and the stores' privacy forms.
- Crash and error reporting that never records tokens or book details.
- **Done when:** the app is published on both stores and the user has checked it on their own phones.

### 14f — The notebook's themes

Different looks for the notebook, asked by the user on 2026-12-27. The open question below comes first. A theme changes how the notebook looks, never what's in it or where it is. They were step 11m of [Phase 11](phase-11-journal.md) until the user put them off to this phase on 2026-12-28. They change the web's notebook, and the app's if it has one.

**Open question:** which looks: a few ready-made ones (recommended: today's, a dark one, a plain lined one and a floral or pastel one), or can the reader also mix their own cover color, paper and font? Is the theme chosen for each year (recommended) or for all notebooks at once?

#### 14f1 — What a theme is

- **Build:** `src/lib/journal-themes.ts`: the list of themes, each with a name, its cover (color, spine, band, text), its paper (color, pattern and its color), its font and its colors for text, accents and charts. Today's look is the first one, and the default.
- **How:** each theme is a set of the tokens `.notebook` already has in `globals.css`, chosen with `data-theme` on the notebook. `Cover.tsx` takes its colors from tokens too, instead of naming them. No section's code knows about themes.
- **The matrix (11h4)** already takes its colors from `--matrix-month-1` to `-12`, with `--matrix-text-*` for the names on them, so another palette only sets those. The user chose shades of one color with this in mind.
- **What must follow it:** anything built with a fixed color since 11a, such as the mosaic's bands, the tracker's segments, and later the collage's papers (11.2k). Those that carry a meaning keep it in every theme.
- **Tests:** `paper-contrast.test.ts` run over every theme and its cover: 4.5:1 for text, 3:1 for large text, borders and charts.
- **Done when:** the notebook looks exactly as before, with all of its colors coming from the theme.

#### 14f2 — The themes

- **Build:** the themes answered in the open question, one at a time, each shown to the user before the next.
- **Papers:** dotted, lined, squared or plain, in CSS with no images. Lines sit under the writing.
- **Tape (asked by the user on 2026-12-27):** the night-sky strip down a page's outer side, as in their journal, comes back here. The drawing is in [journal-tape.tsx](journal-tape.tsx), ready to use: it needs the page's text and year moved in from that side.
- **Fonts:** loaded only for the theme in use. Each is checked with accents, numbers and long reviews, and has its own size, since handwriting runs small.
- **Looked at** with every section in it, at 320, 390 and 1280.
- **Tests:** each theme has every token, and the mosaic's and charts' neighbors can still be told apart.
- **Done when:** the user likes each theme on their phone and laptop.

#### 14f3 — Choosing one

- **Build:** the theme picker, from the cover's pencil: a small cover and page for each theme, seen on the notebook at once, kept with Save and undone with Cancel.
- **Data:** `Notebook.theme`, a name, or empty for the default, in a migration that only adds. Each year has its own, or as answered in the open question. A name that no longer exists shows the default.
- **Also in the sidebar:** the small notebooks of the narrow sidebar take their theme's color.
- **Accessibility:** a group of radio buttons, each named in words and marked with more than color.
- **Later plans:** Phase 15 may keep some themes for a paid plan, so a locked one can be shown disabled, as the dashboard's sections are (`plan.rules.ts`).
- **Tests:** a theme that doesn't exist refused, Cancel, another year's theme left alone, and the cover, pages and page turn all in the same theme.
- **Done when:** two years' notebooks can look different, and still do after a reload.

## Not in this phase

- Offline use and sync (Phase 13's third open question).
- The Kindle import: it stays in the Chrome extension, which reads the Amazon page in a desktop browser.
- Push notifications (for example a reading reminder), which would need their own decision.
