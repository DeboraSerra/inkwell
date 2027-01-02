import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import pg from "pg";
import { APP_ENV, assertTestEnv, BASE_URL, DATABASE_URL, EMULATOR_HOST, JOURNAL_USERS, NEW_USER, PROJECT_ID, TEST_USER } from "./env";

export const AUTH_STATE = "e2e/.auth/user.json";
export const NEW_AUTH_STATE = "e2e/.auth/new-user.json";
export const journalAuthState = (project: string) => `e2e/.auth/journal-${project}.json`;

export const PRIVATE_DOCUMENT = "Ada's Private Notes";

type TestUser = typeof TEST_USER;

const emulator = (path: string, init?: RequestInit) =>
  fetch(`http://${EMULATOR_HOST}${path}`, { ...init, headers: { "content-type": "application/json", authorization: "Bearer owner" } });

// Fresh emulator accounts each run, so their uids and passwords are always known.
const removeAccounts = () => emulator(`/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: "DELETE" });

async function createUser(user: TestUser) {
  const response = await emulator(`/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${APP_ENV.NEXT_PUBLIC_FIREBASE_API_KEY}`, {
    method: "POST",
    body: JSON.stringify({ email: user.email, password: user.password, displayName: user.name }),
  });
  if (!response.ok) throw new Error(`The Auth emulator refused the test user: ${await response.text()}`);
  return ((await response.json()) as { localId: string }).localId;
}

// Through the real login page, which also creates the User row.
async function signIn(user: TestUser, state: string) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${BASE_URL}/login`);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`${BASE_URL}/`);
  mkdirSync("e2e/.auth", { recursive: true });
  await page.context().storageState({ path: state });
  await browser.close();
}

const BOOKS: { title: string; authors: string[]; status: string; formats: string[]; tags: string[] }[] = [
  { title: "The Quiet Orchard", authors: ["Mara Lind"], status: "TO_READ", formats: ["EBOOK"], tags: ["slow burn", "found family"] },
  { title: "Salt and Lanterns", authors: ["Ines Okafor", "Tom Vale"], status: "TO_READ", formats: ["PHYSICAL", "AUDIO"], tags: [] },
  { title: "A Map of Small Hours", authors: ["June Park"], status: "WISHLIST", formats: [], tags: ["epistolary"] },
  { title: "Glass Harbour", authors: ["Petra Novak"], status: "READING", formats: ["EBOOK", "AUDIO"], tags: [] },
  { title: "The Ninth Bell", authors: ["Arun Mehta"], status: "FINISHED", formats: ["PHYSICAL"], tags: ["heist"] },
  { title: "Winter Ledger", authors: ["Cleo Hart"], status: "DNF", formats: ["EBOOK"], tags: [] },
  { title: "The Tenth Bell", authors: ["Arun Mehta"], status: "FINISHED", formats: ["EBOOK", "AUDIO"], tags: [] },
];

// The month each was finished in last year, as its book. All but one of the matrix's pairs are left to choose.
const READ_LAST_YEAR: Readonly<Record<string, string>> = { "Glass Harbour": "03", "The Ninth Bell": "07", "Winter Ledger": "10" };

// A calendar day some days ago, at midnight as the app stores it, but never before this year:
// the journal's tests need last year to have only what's put there on purpose, in January too.
function dayThisYear(daysAgo: number) {
  const now = new Date();
  const [year, month, day] = [now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()];
  return new Date(Math.max(Date.UTC(year, month, day - daysAgo), Date.UTC(year, 0, 1)));
}

// The test user's library, replaced on every run. Shared catalog rows are keyed by id, so reruns reuse them.
async function seedLibrary(userId: string) {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  const lastYear = new Date().getUTCFullYear() - 1;
  const picks = new Map<string, string>();
  try {
    const genre = await client.query<{ genreId: string; tropeId: string }>(
      'SELECT "genreId", "tropeId" FROM "GenreTrope" ORDER BY "genreId", "tropeId" LIMIT 1',
    );
    const topic = genre.rows[0];
    await client.query('DELETE FROM "UserBook" WHERE "userId" = $1', [userId]);
    for (const [index, book] of BOOKS.entries()) {
      const bookId = `e2e-book-${index + 1}`;
      await client.query(
        `INSERT INTO "Book" ("id", "title", "authors", "dedupeKey", "tags", "pageCount", "metadataSource", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, 'MANUAL', now())
         ON CONFLICT ("id") DO UPDATE SET "title" = excluded."title", "authors" = excluded."authors",
           "dedupeKey" = excluded."dedupeKey", "tags" = excluded."tags", "pageCount" = excluded."pageCount"`,
        [bookId, book.title, book.authors, `e2e ${book.title.toLowerCase()}`, book.tags, 200 + index * 50],
      );
      if (topic) {
        await client.query(
          `INSERT INTO "BookGenre" ("bookId", "genreId", "source") VALUES ($1, $2, 'AI') ON CONFLICT DO NOTHING`,
          [bookId, topic.genreId],
        );
        await client.query(
          `INSERT INTO "BookTrope" ("bookId", "tropeId", "source") VALUES ($1, $2, 'AI') ON CONFLICT DO NOTHING`,
          [bookId, topic.tropeId],
        );
      }
      const userBook = await client.query<{ id: string }>(
        `INSERT INTO "UserBook" ("id", "userId", "bookId", "formats", "status", "source", "addedAt", "updatedAt")
         VALUES (gen_random_uuid()::text, $1, $2, $3::"BookFormat"[], $4::"ReadingStatus", 'MANUAL', now() - $5 * interval '1 second', now())
         RETURNING "id"`,
        [userId, bookId, book.formats, book.status, index],
      );
      if (book.status !== "TO_READ" && book.status !== "WISHLIST") {
        const outcome = book.status === "READING" ? null : book.status;
        await client.query(
          `INSERT INTO "ReadThrough" ("id", "userBookId", "startedAt", "endedAt", "outcome", "updatedAt")
           VALUES (gen_random_uuid()::text, $1, $2, $3, $4::"ReadOutcome", now())`,
          [userBook.rows[0].id, dayThisYear(20).toISOString(), outcome ? dayThisYear(0).toISOString() : null, outcome],
        );
      }
      // Read last year too, which gives that year a notebook.
      const month = READ_LAST_YEAR[book.title];
      if (month) {
        const readId = randomUUID();
        await client.query(
          `INSERT INTO "ReadThrough" ("id", "userBookId", "startedAt", "endedAt", "outcome", "updatedAt")
           VALUES ($1, $2, $3, $4, 'FINISHED', now())`,
          [readId, userBook.rows[0].id, `${lastYear}-${month}-01`, `${lastYear}-${month}-20`],
        );
        await client.query(
          `INSERT INTO "MonthPick" ("id", "userId", "year", "month", "readId", "updatedAt")
           VALUES (gen_random_uuid()::text, $1, $2, $3, $4, now())`,
          [userId, lastYear, Number(month), readId],
        );
        picks.set(month, readId);
      }
      if (book.status === "READING") {
        await client.query(
          `INSERT INTO "ReadingSession" ("id", "userBookId", "date", "percent")
           SELECT gen_random_uuid()::text, $1, day, percent FROM (VALUES ($2::date - 1, 20), ($2::date, 35)) AS read (day, percent)
           WHERE date_part('year', day) = date_part('year', $2::date)`,
          // This machine's day, which the browser is on too; the database's can be ahead.
          [userBook.rows[0].id, new Date().toLocaleDateString("en-CA")],
        );
      }
    }
    // One left unfinished, which can't be added to a year that's over.
    await client.query(
      `INSERT INTO "TrackedSeries" ("id", "userId", "year", "name", "bookCount", "position", "updatedAt")
       VALUES (gen_random_uuid()::text, $1, $2, 'Discworld', 5, 1, now())`,
      [userId, lastYear],
    );
    // July's was liked more than March's. The read with the lower id is stored first.
    const [march = "", july = ""] = [picks.get("03"), picks.get("07")];
    const [first, second] = march < july ? [march, july] : [july, march];
    await client.query(
      `INSERT INTO "MatrixChoice" ("id", "userId", "firstReadId", "secondReadId", "isFirstLiked", "updatedAt")
       VALUES (gen_random_uuid()::text, $1, $2, $3, $4, now())`,
      [userId, first, second, first === july],
    );
  } finally {
    await client.end();
  }
}

// Enough of the shared catalog for the public home page's shelves, which only have books
// with a synopsis, a cover, an author and a genre, and one document that must never be there.
// The covers' address doesn't exist, so the tests ask other sites for nothing.
async function seedPublicBooks(ownerId: string) {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    const titles = [...Array.from({ length: 20 }, (_, index) => `Public Book ${index + 1}`), PRIVATE_DOCUMENT];
    for (const [index, title] of titles.entries()) {
      const id = `e2e-public-${index + 1}`;
      await client.query(
        `INSERT INTO "Book" ("id", "title", "authors", "dedupeKey", "pageCount", "description", "coverUrl", "ownerId", "metadataSource", "updatedAt")
         VALUES ($1, $2, '{Ola Berg}', $3, 300, 'A lighthouse keeper finds a library under the sea.', 'https://covers.invalid/1.jpg', $4, 'MANUAL', now())
         ON CONFLICT ("id") DO UPDATE SET "title" = excluded."title", "ownerId" = excluded."ownerId"`,
        [id, title, `e2e ${title.toLowerCase()}`, title === PRIVATE_DOCUMENT ? ownerId : null],
      );
      await client.query(
        `INSERT INTO "BookGenre" ("bookId", "genreId", "source")
         SELECT $1, "id", 'AI' FROM "Genre" WHERE "name" = 'Fantasy' ON CONFLICT DO NOTHING`,
        [id],
      );
    }
  } finally {
    await client.end();
  }
}

// Each run's emulator accounts have new uids, so last run's User rows (same emails)
// would block signing in. Their libraries, tokens and limits go with them.
async function removeLastTestUsers() {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    await client.query('DELETE FROM "User" WHERE "email" = ANY($1)', [[TEST_USER, NEW_USER, ...JOURNAL_USERS].map(({ email }) => email)]);
  } finally {
    await client.end();
  }
}

export default async function globalSetup() {
  assertTestEnv();
  const env = { ...process.env, ...APP_ENV };
  execFileSync("npx", ["prisma", "migrate", "deploy"], { env, stdio: "inherit" });
  execFileSync("npx", ["prisma", "db", "seed"], { env, stdio: "inherit" });
  await removeLastTestUsers();
  await removeAccounts();
  const userId = await createUser(TEST_USER);
  await createUser(NEW_USER);
  await signIn(TEST_USER, AUTH_STATE);
  await signIn(NEW_USER, NEW_AUTH_STATE);
  await seedLibrary(userId);
  await seedPublicBooks(userId);
  for (const user of JOURNAL_USERS) {
    const readerId = await createUser(user);
    await signIn(user, journalAuthState(user.project));
    await seedLibrary(readerId);
  }
}
