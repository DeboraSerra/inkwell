# Phase 16 — AI librarian

[← Plan overview](README.md)

⏳ Planned (2026-12-19), asked by the user. Open questions pending.

An assistant, powered by the Claude API, that knows the reader's library and helps them with it. **Only the user's own account has it for now:** every other account sees nothing of the chat and can't reach its endpoints.

**Applies to every step**

- The module `src/server/librarian/`, started in Phase 9g (model, service, controller, rules), following "Backend architecture" in `AGENTS.md`. Claude is called from server-only code through `src/config/anthropic.ts`.
- Each step ends with `npx tsc --noEmit`, `npm run lint` and `npm test` passing; the user runs `npm run build` at the end.

## 16a — Access for one user

1. A server-side allowlist: `LIBRARIAN_USER_IDS` (comma-separated user ids, documented in `.env.example`), read in the service. Not a `NEXT_PUBLIC_` variable.
2. `librarian.service.canUseLibrarian(userId)` gates every chat action and route: anyone else gets a 404, never a hint that it exists.
3. The Librarian page and its place in the navigation are for everyone (Phase 9g); only allowed users see the chat on it.
4. Tests: allowed and refused users, on the service and on each endpoint.

## 16b — What it knows

1. The reader's own data only, read through existing services with `userId` first: their lists, formats, read dates, genres, tropes and tags, and (once Phase 11 exists) their journal.
2. Given to Claude as tools that read, rather than a whole library pasted in, so a large library fits. See open question 3.
3. Private books (Amazon Docs) are left out unless the reader allows it, as in 8.2e.

## 16c — The conversation

1. On the `/librarian` page, which Phase 9g builds for every account: a chat for the allowed account only, with streamed answers, books mentioned shown as cards linking to their pages.
2. Conversations kept or not (open question 4); if kept, per user, with row-level security on the new tables.
3. Rate-limited per user (`consumeRateLimit`, a new `AI_LIBRARIAN` limit), with a daily cap on tokens.

## 16d — Privacy and closing

1. `/privacy` says what's sent to Anthropic when the librarian is used.
2. Accessibility: the chat is keyboard usable, announces new answers politely, with axe tests.

## Open questions

To be answered when Phase 16 starts, before any step is built (the user, 2026-12-19).

1. **What should it do first?** For example: recommend the next read from the TBR (by mood, length, genre), answer questions about the library ("how many fantasy books did I finish this year?"), suggest books to buy for the wishlist, or summarize reading habits.
2. **Can it change anything?** Read-only, or also act (move a book to a list, add to the wishlist), each change confirmed by the reader first? Recommended: read-only to start.
3. **Books outside the library:** may it suggest books the reader doesn't have, using Open Library and Google Books searches as tools?
4. **History:** keep past conversations, or start fresh each time? Recommended: keep them, with a delete button.
5. **Model:** Sonnet 5.5 for conversation quality, or Haiku 5.5 for cost? Recommended: Sonnet 5.5.
6. **Where does it live?** Decided on 2026-12-26: on the Librarian page from Phase 9g. Its own page, a panel opened from anywhere, or a box on the dashboard?
7. **The phase number:** after which phase should it be built?
