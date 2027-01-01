# Phase 10 — Profile

[← Plan overview](README.md)

✅ Closed (2026-12-27): all steps built, the build and the browser accessibility tests pass, and the user did the signed-in checks. Before the next deploy, Supabase needs the migrations `20261227120000_add_user_profile` and `20261227130000_add_user_hidden_sections`, or sign-in fails there. Asked by the user on 2026-11-21, to come after the dashboard (Phase 9) and before Phase 11.

Goal: the reader can see and edit their profile: everything stored about them except the email.

**What's stored today** (`User` in `prisma/schema.prisma`): `email`, `name`, `photoUrl` and `age`. `name` and `photoUrl` come from Firebase at sign-in (`auth.service.ts`); `age` is never set. The Settings page already has a "Profile" tab (`components/pages/settings/Profile.tsx`) that only says "Welcome".

## 10.0a — Goal circle: a new color for each loop

✅ Built (2026-12-27).

Asked by the user on 2026-12-26, to be done before everything else in this phase. It's a dashboard change (Phase 9 is closed), not part of the profile.

Today the circle stops when the goal is met: `goalPercent` (`src/server/goals/goal.rules.ts`) is capped at 100, so 75% read on a 20% day looks the same as 20%.

1. **Loops:** past the goal the circle starts again, over the full one before it, in the next color. First loop: the current color (`chart-2`). Second: the primary color. Third, fourth and fifth: `chart-3`, `chart-4` and `chart-5`. Then the same five again, from the first.
2. **Exactly on the goal** is one full circle in the first color; the second loop starts with anything past it. 75% on a 20% goal is three full loops and a fourth at 75%.
3. **All three goals** use it: books per year, books per month and percentage per day (`dashboard/YearGoal/GoalProgress.tsx`), past years included.
4. **Rules:** a pure function in `goal.rules.ts` gives the current loop and how full it is, replacing the cap in `goalPercent`.
5. **Colors** come from the app's palette (theme tokens), in light and dark. Two loops in a row must be easy to tell apart, and each must stand out from the empty track (3:1).
6. **Never by color alone:** the count and the goal stay written in the middle, with "Goal reached!" under the circle. The circle stays hidden from screen readers.
7. **Tests:** the rule (nothing read, under, exactly on and past the goal, several loops, colors repeating), the component's color for each loop, and the dashboard's browser accessibility tests.

### Outcome (2026-12-27)

- `goal.rules.goalLoop` replaces `goalPercent`: which loop it is, from 1, and how full. `GoalProgress.tsx` draws it over the loop before, in that loop's color.
- **Deviation from item 5:** some of the chosen colors are under 3:1 against the empty track (light: `chart-2` 2.97, `chart-5` 1.95; dark: `chart-3` 2.49), and some neighbors are close (as low as 1.52). The colors are kept: only the first loop ever touches the track, and from the second on a thin gap in the page's background color separates the arc's ends from the loop under it.
- No migration.

## 10.0b — Streak log: books being read that day come first, and fewer years

✅ Built (2026-12-27).

Asked by the user on 2026-12-26, to be done after 10.0a and before the profile. Also a dashboard change.

Today the books for a day are listed as: those already logged that day, then Reading, then every book finished on that day or later, then the TBR, each by title. So a book read that week is mixed with books finished months later.

1. **New order:** already logged that day; then the books whose read covers the day; then the rest as today (Reading, Finished, TBR), each by title.
2. **A read covers the day** from its start date to its end date, both included. One still open covers every day from its start on.
3. **Missing dates:** with no start date, only the end day itself counts; with no dates at all, the book stays in its usual group. A date with only a month or a year covers all of it.
4. **The read compared is the one the day would be saved to:** the current one for a book on Reading, and `finishedReadOn` for one on Finished. A book on the TBR isn't moved up by an earlier read, since logging it starts a new one.
5. **Where:** a pure rule in `src/server/journal/`; `reading-session.model.listLogBooks` also loads start dates and open reads; `journal.service.listLogBooks` orders the books. The dialog (`LogBookDialog.tsx`) doesn't change: it shows them as they arrive, and a ticked book still doesn't jump. No migration.
6. **Fewer years in the calendar:** its year list (`StreakLogDialog.tsx`) goes back to 1900 today. It will start at the first year of the dashboard's year select and end this year, since days to come can't be logged. A new reader gets this year only, and on 1 January the year before too, so the day before can be logged.
7. **Where the first year comes from:** a pure rule and a query scoped by `userId`, next to the dashboard's `yearOptions` and `getDashboardYears` (`src/server/stats/`), passed to the dialog. A day before it is also refused by the server, in `loadLogBooks` and `saveLogDay`.
8. **Tests:** the rule (first and last day, the day before and after, open reads, missing and partial dates), the service's order, the first year (from a start, an end or a logged day, and with nothing yet), an earlier day refused, and the models scoped by `userId`.

### Outcome (2026-12-27)

- **Order:** `journal/log-books.rules.ts` (`readToLog`, `readCovers`), used by `journal.service.listLogBooks`.
- **Years:** `stats.rules.firstLogYear` and `stats.service.getFirstLogYear`, passed from `CurrentlyReading` to `StreakLogDialog`. `loadLogBooks` and `saveLogDay` refuse an earlier day ("Pick a day from 2024 on.").
- **What the choice of year means:** days in a year before the first finished book can't be logged or edited, even when a book was already being read then.
- A finished read with a start but no end covers only its start, as one with only an end covers only that.
- No migration.

## 10.0c — Total pages on the dashboard

✅ Built (2026-12-27).

Asked by the user on 2026-12-26, to be done after 10.0b and before the profile. The journal's "Then vs now" (Phase 11) uses the same total.

1. **What it shows:** the pages of the books finished in the year picked in the dashboard's year select. A book finished twice counts twice, as in the other sections.
2. **Which page count:** the reader's own, then the catalog's.
3. **Books with no page count** add nothing. "+2 missing" beside the title says how many there are and opens the list of them, each linking to its page, as a day of the calendar does (asked by the user, 2026-12-27). With no pages at all, the total is 0.
4. **Computed, never stored:** a query in `src/server/stats/` scoped by `userId`, and a pure rule for the sum. It returns the total and how many books are missing. No migration.
5. **Text, not a chart:** the number with its thousands separator ("12,480 pages"), readable by a screen reader as it is.
6. **Tests:** the sum (own count over the catalog's, rereads, missing counts, none at all), the query's scope and year limits, and the dashboard's browser accessibility tests with books and for a new reader.
7. **Decided on 2026-12-27:** only finished books, audiobooks included when their page count is known, in a section of its own: first at the bottom of the page, then moved by the user above the calendar.

### Outcome (2026-12-27)

- `components/pages/dashboard/TotalPages/`, above the reading calendar. The two together are as tall as "Books finished by month" and "Books finished by format" beside them; on a phone, the pages come right before the calendar. It follows the year select, through `YearSections.tsx`.
- `stats.model.listFinishedPages`, `stats.rules.pageTotal` and `stats.service.getPageTotal`, for "Then vs now" (Phase 11) to use too.
- A reread adds its pages again, but a book with no page count is listed once in `missing` (`TotalPages/MissingPages.tsx`, on the shared `BookList.tsx`).
- No migration.

## 10.0d — Fixes to "Currently reading": the streak on phones, and the books' order

✅ Built (2026-12-27).

Asked by the user on 2026-12-27.

**The streak on phones.** Cause found (2026-12-27): the "Track progress" form for an audiobook. Its times ("16 h 4 m / 21 h 25 m") left no room for the "Time remaining" select, which fell to a second line up to 390px wide.

1. **Checked so far (2026-12-27):** a copy of the reading card's layout with made-up data, from 320 to 430px wide: the streak, its seven days and the buttons fit, with nothing overlapping or cut off. Not checked: the real card signed in, "Edit streak log" and its book list, and a real phone.
2. **Reproduce it first,** signed in at a phone's width, then fix the cause (`CurrentlyReading/Streak.tsx`, `ReadingTracker.tsx`, `StreakMenu.tsx`, `StreakLogDialog.tsx` or `LogBookDialog.tsx`).
3. **Tests:** one that fails without the fix; for a layout problem, in `e2e/dashboard.spec.ts`, which also runs at a phone's size.

**The books keep their order when one is marked as read.** Cause found (2026-12-27):

1. **Why it changes:** the books are already ordered by start date, latest first, and those with no start date go last (`stats.rules.sortByLatestStart`). "I read today" gives a book with no start date today's (`journal.service.markReadToday`), so it jumps from the end to the front.
2. **The fix:** the order stays by start date, and `ReadingTracker.tsx` keeps the books where they are while the page is open. A book just added goes to its place by start date, and one that leaves Reading is taken out. The next visit or reload orders them by start date again, so a book first marked that day moves to the front then.
3. **Not changed:** marking a book still sets its missing start date. No migration.
4. **Tests:** the order kept after marking a book with no start date and after a day is logged earlier than a book's start, the picked book staying in the middle, a book added and one removed, and a new visit ordered by start date.

### Outcome (2026-12-27)

- **Times as "0:00"** (chosen by the user), with two digits for the minutes, in `common/TrackProgress.tsx` (`TimeInput`). They and the select stay on one line from 320px, where the select's text is cut short below 360px.
- **Blank at 0%** (asked by the user, 2026-12-27): pages and times start empty until there's progress, with the total filled in; a percentage still shows 0. "Update" with nothing typed asks for a number.
- **Order:** `CurrentlyReading/keep-order.ts`, used by `ReadingTracker.tsx`. On the next visit the books are ordered by start date again, as the user confirmed.
- No migration.

## 10.0e — Load Debora's library from the backup into the local reader2

✅ Done on 2026-12-27, asked by the user that day. A one-off for the local database, to test with a real library; the app doesn't change.

**Checked (2026-12-27), reading only:** the backup (`~/inkwell-backup.dump`, from 2026-12-26) and the local database have the same 25 migrations and Postgres 17, and every genre and trope of the backup exists locally. Debora's account there has 1,516 books (56 are private documents), 129 reads, 170 reading sessions and 3 goals. The local reader2 has 11 books, 7 sessions and 4 goals. The backup also has 3 other accounts, which are never copied.

1. **Local only:** the script refuses to run unless the database's host is this machine. It never connects to Supabase.
2. **Save the local database first,** with `pg_dump` in its container, to a file outside the repository, so it can be put back.
3. **Read the backup in memory only,** since it holds the other accounts too.
4. **Only Debora's data:** the books in the library (`UserBook`), their reads, sessions and goals, and the catalog books they need with their genres and tropes. Not copied: the account itself, API tokens, rate limits, enrichment batches, the public wishlist link, and 40 private documents that aren't in the library.
5. **The user is replaced:** everything goes to reader2's existing account, which keeps its sign-in. Private documents become reader2's.
6. **Catalog books already here are reused,** by ASIN, then ISBN-13 (about 130), and left as they are; the others are added. Genres and tropes are matched by name, since their ids differ.
7. **New ids** for every copied row, all in one transaction: everything is copied or nothing is. The other local accounts, Debora's too, aren't touched.
8. **A dry run first** shows the counts, and the real run waits for the user's go-ahead.
9. **Checks:** the counts above against reader2's afterwards, the other local accounts' counts unchanged, and no row left pointing to another account.
10. **Private data stays out of the repository:** neither the backup nor anything read from it is committed, and the script holds no email or title.

### Outcome (2026-12-27)

- reader2 has the 1,516 books, 129 reads, 170 sessions and 3 goals, with the 56 private documents now its own. Its earlier 11 books, 8 reads, 7 sessions and 4 goals were deleted.
- The catalog gained 1,384 books (1,620 now); 132 already here were reused and left as they were. The other local accounts' data is unchanged.
- **Changed from the plan:** the backup was read in memory instead of through a temporary database, so nothing of the other accounts was written anywhere.
- **To undo:** the local database from before is in `~/inkwell-local-before-reader2.dump`. Restoring it puts back the whole local database, not only reader2.

## 10a — Backend

✅ Built on 2026-12-27.

1. **`user.model.ts`:** `updateUserProfile(userId, data, db)`, an `update` by `id = userId`.
2. **Sign-in must not undo edits:** `upsertUser` already keeps `name` on update, but overwrites `photoUrl` from Firebase on every sign-in. Keep the reader's photo once they've set or removed it (a `photoEdited` flag, or only filling it when empty; see open question 3).
3. **`profile.schema.ts` (zod):** `name` trimmed, 1–80 characters, or empty to clear; `photoUrl` an `https` address, at most 2,048 characters, or empty; a full birth date (`birthDate`) and an IANA timezone, both optional. The email is not accepted.
4. **`auth.service.updateProfile(userId, input)`** validates and saves; **`auth.controller.updateProfileAction`** authenticates with `requireUser()`, parses the FormData, maps `ValidationError` to field messages, and revalidates the layout (the sidebar footer shows the name).
5. **`GET /api/me`** keeps returning the same fields, now with the edited values.
6. **Tests** in `src/server/tests/auth/`: the schema (lengths, trimming, bad addresses), the service with the model mocked, the model scoped by `userId`, the controller refusing a signed-out call, and sign-in not overwriting an edited name or photo.

### Outcome (2026-12-27)

- **Migration `20261227120000_add_user_profile`:** `User.birthDate` (a date), `timeZone` (an IANA name) and `photoEdited`. Applied to the local database only; Supabase needs it with the next deploy. `User.age` was never filled in and is now unused; it stays, since migrations only add.
- **`auth.controller.updateProfile`** (a form action), `profile.schema.ts`, `profile.rules.ts` (`ageOn`, `isTimeZone`), `auth.service.updateProfile`, and `updateProfile` and `refreshPhoto` in `user.model.ts`. The form's fields are `name`, `photoUrl`, `timeZone`, and `birthDay`, `birthMonth`, `birthYear` (`PartialDateField` with `name="birth"`). A field that isn't sent isn't changed; a blank one is cleared.
- **Photo:** Google's keeps refreshing at sign-in until the reader changes or removes theirs. Saving the form with the same address doesn't count as a change.
- **Birth date:** a full date, for an age from 13 to 120.
- `GET /api/me` still returns only the id, email and name.
- **For 10b:** nothing uses the timezone yet, and `/privacy` must name the birth date and timezone when the form can save them.

## 10b — Profile UI

✅ Built on 2026-12-27, from the user's own draft (to check signed in).

1. The existing "Profile" tab in `/settings` (reachable as `/settings?tab=profile`, from 9d) becomes a form: photo preview, name, the open-question fields, and the email shown read-only with a note that it comes from the sign-in account.
2. shadcn components (`Input`, `Field`, `Button`, `Avatar`), the same field components as the book form where they fit, Server Action submit with pending state and inline errors.
3. The sidebar footer's "Settings" item can also be labelled "Profile" (see open question 1).
4. `/privacy` says the profile fields are stored and editable, and that they're deleted with the account.
5. Check it signed in, on a phone and a desktop width; mark the phase done here and in `README.md`, with an "Outcome" section.

### Outcome (2026-12-27)

- **`settings/Profile/Profile.tsx`** (`ProfileDetails`): email, name, birthday and timezone as text, with one pencil that opens every field filled in, and one Save and Cancel in the pencil's place. The photo is large, under the section's title (beside it on phones; `ProfilePhoto.tsx`, `Section`'s `aside`). Its address is only a field while editing, under the photo (on phones, under the email and buttons), which previews it once typing pauses (`use-photo-preview.ts`) and goes back to the saved one on Cancel. With no photo, the initial is in gold, and small on phones. Layout "option C", picked by the user from drawings after a first right-aligned version. The section's height changes smoothly (`use-smooth-height.ts`), and at once for readers who ask for less motion. The email is read-only. It replaces the "Welcome" heading.
- **Birthday** is `PartialDateField`, and the server refuses a date without its day, month and year. **Timezone** is a searchable list of the browser's timezones (`TimeZoneField.tsx`); emptying it goes back to the browser's.
- **Default timezone:** a reader with none gets their browser's stored, on any page of the app (`hooks/use-default-time-zone.ts`, called in `BooksContext` → `auth.controller.saveDefaultTimeZone`). It never replaces one already there. **Changed by F35 (2027-01-01):** the stored timezone always follows the browser's, and it's shown in the profile but not editable.
- `TextField` and `PartialDateField` take an `error`, shown under the field.
- The settings page is at most 768px wide, as the book's page is (`max-w-3xl`).
- The sidebar's account menu says "Profile" instead of "Settings"; the page is still titled "Settings".
- `/privacy` covers the name, photo, birthday and timezone.

## 10c — Name and birthday when creating an account

✅ Built on 2026-12-27 (to check with a real new account).

Asked by the user on 2026-11-22, as name and age.

1. **`/login`, "Create an account" only** (`components/pages/login/EmailSignInForm.tsx`): two optional fields, **Name** and **Birth date** (stored instead of an age, question 2), after email and password. "Sign in" and "Continue with Google" don't show them.
2. **Saved through the same rules as the profile:** `profile.schema.ts` (10a) validates them; an empty field stores nothing. Age is a whole number in the range of open question 2, stored as that question decides.
3. **How they reach the server:** `auth.controller.signIn(idToken, next)` gains an optional profile argument, validated, and passed to `upsertUser` only when the account's `User` row is created, so signing in again never overwrites a profile edit. Not sent to Firebase (open question 4).
4. **Errors:** a bad age shows next to the field before Firebase creates the account; a server-side rejection after it shows a message and still signs in, the fields being optional.
5. **Accessibility:** both fields labelled, Age as `inputMode="numeric"` with a hint that it's optional; the axe check in `EmailSignInForm.test.tsx` covers the "Create an account" state, and the Playwright tab-order check on `/login` still passes.
6. **Tests:** the form (fields only when creating, sent trimmed, empty sends nothing, bad age blocked), the controller (validated, ignored for an existing user), the service and model (only on create, scoped by `userId`).
7. `/privacy` says the name and age given at sign-up are stored and editable (with 10b's change).

### Outcome (2026-12-27)

- **`EmailSignInForm.tsx`:** "Name (optional)" and "Birthday (optional)", only on "Create an account". They're checked in the browser with the profile's own rules (`profile.schema.ts`) before Firebase creates the account; an error can be fixed or the field emptied.
- **Only those fields are sent** with the ID token (`signUpFields`), never the email or password. They're stored in the `create` half of `upsertUser`, so signing in again can't change them.
- **Changed from the plan:** details the server refuses are left out without a message, since the browser has already checked them and a successful sign-in leaves the page.
- `/privacy` says both can be given at sign-up. No migration.
- **Show or hide passwords** (asked by the user, 2026-12-27): `common/FormFields/PasswordInput.tsx` on `/login`. Not on the extension's token field: the user removed it there, since the token isn't something to edit.

## 10d — Reset the password from the profile

✅ Built on 2026-12-27 (to check signed in). Asked by the user on 2026-12-27.

**Already there:** "Forgot password?" on `/login`, under "Sign in" (`EmailSignInForm.tsx`, `sendPasswordResetEmail`). It emails a link to choose a new password, and says the same whether or not the account exists.

1. **"Reset password" in Settings → Profile,** for readers who sign in with an email and password.
2. **Whether the account has a password** comes from Firebase on the server (the account's sign-in providers), never from the browser.
3. **The account is always the signed-in one:** its email is read from the session, never from the request.
4. **Accessibility:** the result is announced, and the button says what it does.
5. **Tests:** an account with a password, one with Google only, a signed-out call, Firebase failing, and the "Forgot password?" flow still passing.
6. `/privacy` changes only if what's stored or sent does.

### Outcome (2026-12-27)

- **"Reset password" section** (`settings/Profile/ResetPasswordForm.tsx`), between Profile and Wishlist, where the user put it: a "Reset password" button that opens the current password and the new one twice, each with its show button. Only for accounts with a password (`auth.service.hasPassword`, asked of Firebase); hidden too when Firebase doesn't answer.
- **The browser changes it straight with Firebase** (`config/firebase-session.changePassword`), after signing in with the current one, so Inkwell's server never sees either password.
- **This device stays signed in, the others don't** (the user's later choice): Firebase ends every session when the password changes, so the browser signs in again with the new one and `auth.controller.renewSession` sets a new cookie. If that part fails, the form says the password is changed and to sign in again. The extension's API tokens keep working: they're revoked in their own tab.
- At least 8 characters, as when creating an account (`lib/password.ts`), and different from the current one.
- **"Create an account"** asks for the password twice too (asked by the user, 2026-12-27). Both forms say the two are different from the second one's first letter until they're the same.
- `/privacy` didn't need a change, and there's no migration.

## 10e — Choose what the dashboard shows

✅ Built (2026-12-27); Supabase needs its migration. Asked by the user on 2026-12-27.

1. **A "Dashboard" section in Settings → Profile,** with a switch for each dashboard section: currently reading (with the reading streak), reading goal, total pages, reading calendar, books per month, book formats, most read genres and most read authors. All are on by default.
2. **Stored per user, as the hidden ones** (`User.hiddenSections`, a list, empty by default; a migration that only adds). A section added to the app later then shows for everyone. The names are checked against a fixed list on the server.
3. **Backend:** a pure list of the sections in `src/server/dashboard/` (`*.rules.ts`), a service and a controller action that authenticate, validate and save, scoped by `userId`.
4. **A hidden section isn't loaded at all,** so its queries don't run, for this year or another one (`YearSections.tsx`, `dashboard.controller.loadDashboardYear`).
5. **No gaps in the grid:** the sections have fixed places today (total pages and the calendar share a column as tall as the two charts beside them), so the layout must close up for any combination, on phones and desktop.
6. **Hiding deletes nothing:** goals, streaks and progress keep counting, and come back when the section is shown again.
7. **The extension guide isn't in the list:** it already has its own way to be dismissed.
8. **Accessibility:** each switch is named by its section and announces a failed save, as the wishlist's does (`WishlistShareSwitch.tsx`).
9. **Tests:** the rules (unknown names refused), the service and model by user, the switches, the dashboard with sections hidden, one at a time and all of them, and `e2e/dashboard.spec.ts`.
10. `/privacy` changes only if the choice counts as something it should list.

### Outcome (2026-12-27)

- **Settings → Dashboard,** a tab the user added, with the goals (moved from Profile) and "Available stats": a switch for each section, saved at once. "Currently reading" and its streak have none and always show.
- **Stored** in `User.hiddenSections` (migration `20261227130000_add_user_hidden_sections`). The names are in `dashboard/sections.rules.ts`, read and saved by `dashboard.service.ts` and `dashboard.controller.setSectionShown`. A hidden section isn't loaded, for any year. With all of them hidden there's no year select.
- **Ready for plans (Phase 15):** `plan/plan.rules.lockedSections` lists what a plan leaves out, nothing for now. A locked section is off the dashboard and refused by the server; its switch is off and disabled, with "Upgrade plan" beside it, and the reader's own choice is kept.
- **Places by what's shown** (`lib/dashboard-layout.ts`): a short section takes the place of a hidden one, and the last of an odd number has its row. All 128 combinations were checked in Chrome at 1280 and 390: no gaps, overlaps or sideways scrolling.
- `/privacy` lists the choice.

**Done when**

- The reader can change and clear their name, photo and the other fields, and the change shows in the sidebar and survives signing out and back in.
- A new email account can give a name and age, or skip both; they appear in the profile, and signing in again doesn't change them.
- A reader with a password can reset it from the profile, and one who forgot it can from the login page.
- The reader can hide and show each dashboard section from the profile, and the dashboard has no gaps.
- The email can't be changed by any request.
- `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` pass.

## Open questions

1. **Where does it live (10b)?** Answered on 2026-12-27, below.
2. **Age (10a):** answered on 2026-12-27, below.
3. **Photo (10a):** answered on 2026-12-27, below.
4. **Sync to Firebase (10a):** answered on 2026-12-27, below.
5. **More fields (10a):** answered on 2026-12-27, below.
6. **First year of the streak calendar (10.0b):** answered on 2026-12-27, below.
7. **Total pages, what counts (10.0c):** answered on 2026-12-27, below.
8. **Total pages, audiobooks (10.0c):** answered on 2026-12-27, below.
9. **Total pages, where (10.0c):** answered on 2026-12-27, below.
10. **Reading streak on phones (10.0d):** answered on 2026-12-27, below.
11. **reader2's own data (10.0e):** answered on 2026-12-27, below.
12. **The script (10.0e):** answered on 2026-12-27, below.
13. **How to reset (10d):** answered on 2026-12-27, below.
14. **Google-only accounts (10d):** answered on 2026-12-27, below.
15. **Other devices (10d):** answered on 2026-12-27, below.
16. **Saving (10e):** answered on 2026-12-27, below.
17. **Currently reading (10e):** answered on 2026-12-27, below.
18. **Everything hidden (10e):** answered on 2026-12-27, below.
19. **Order (10e):** answered on 2026-12-27, below.

### Answered (2026-12-26)

- **Goal circle colors (10.0a):** after the second loop, `chart-3`, `chart-4` and `chart-5`, then back to the first color.

### Answered (2026-12-27)

- **First year of the streak calendar (10.0b, question 6):** the same years as the dashboard's year select, so from the first finished book.
- **Total pages (10.0c, questions 7–9):** finished books only; audiobooks count when their page count is known; in an extra section, now above the calendar.
- **1 January (10.0b):** the day before can still be logged, by a new reader too.
- **Reading streak on phones (10.0d, question 10):** the audiobook times, to be written "0:00" instead of "0 h 0 m"; seen on the user's phone, both on the local server and in production.
- **The books' order (10.0d):** by start date again on the next visit.
- **Loading the backup (10.0e, questions 11 and 12):** reader2's own books, sessions and goals are replaced; the script runs once, from outside the repository.
- **Password reset (10d, questions 13–15):** typed in the profile, current and new; hidden for Google-only accounts; this device stays signed in and the others sign in again (first answered as every device, then changed by the user).
- **Dashboard sections (10e, questions 16–19):** each switch saves at once; "Currently reading" always shows with its streak, with no switch, so the dashboard is never empty; only show and hide, no reordering, with places that follow what's shown; a section outside the plan has its switch off and disabled with an "Upgrade plan" flag.
- **At sign-up (10c):** the full birthday, as in the profile. A birthday under 13 shows the error, and the account can still be created with it empty.
- **Age (10a, question 2):** a full birth date, optional, for ages 13 to 120.
- **Photo (10a, question 3):** an image address. Uploading a picture moved to [Phase 15](phase-15-subscriptions.md).
- **Name (10a, question 4):** only in Inkwell, not in Firebase.
- **More fields (10a, question 5):** a reading timezone.
- **Where it lives (10b, question 1):** the Profile tab in `/settings`, with the account menu's item renamed to "Profile".
- **The form (10b):** one pencil for every field; photo and timezone are on it; no welcome line. The timezone is stored from the browser when none is set.
