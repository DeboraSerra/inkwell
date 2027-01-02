import { expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./expect-accessible";
import { journalAuthState, NEW_AUTH_STATE } from "./global-setup";
import { expectNoSidewaysScroll, tabThrough } from "./page-checks";

// The journal's notebook (Phase 11), for this year and for last, when the test
// user read books too. Each project has its own reader, whose library it changes.

const THIS_YEAR = new Date().getUTCFullYear();
const LAST_YEAR = THIS_YEAR - 1;

// Each page's address and title.
const STATISTICS = [
  ["statistics", "Reading statistics"],
  ["statistics/2", "Books by month"],
  ["statistics/3", "Covers by month"],
  ["statistics/4", "The year in numbers"],
  ["statistics/5", "Books added"],
  ["statistics/6", "The year's records"],
  ["statistics/7", "Then vs now"],
] as const;
// No matrix until two months have a book.
const THIS_YEARS = [
  ["contents", "Contents"],
  ["goals", "Reading goals"],
  ["tbr", "TBR tracker"],
  ["tbr/2", "Ebook TBR"],
  ["tbr/3", "Physical TBR"],
  ["tbr/4", "Audiobook TBR"],
  ["series", "Series tracker"],
  ["reading-tracker", "Reading tracker"],
  ["authors", "Author tracker"],
  ["publishers", "Publisher tracker"],
  ["mosaic", "Reading mosaic"],
  ["booktris", "Booktris"],
  ["challenges", "Reading challenges"],
  ["favorites", "Book of the month"],
  ...STATISTICS,
  ["graveyard", "DNF graveyard"],
  ["reading-list", "Reading list"],
] as const;
// Only what it used.
const LAST_YEARS = [
  ["contents", "Contents"],
  ["series", "Series tracker"],
  ["authors", "Author tracker"],
  ["publishers", "Publisher tracker"],
  ["mosaic", "Reading mosaic"],
  ["mosaic/2", "Reading mosaic, page 2"],
  ["booktris", "Booktris"],
  ["favorites", "Book of the month"],
  ["matrix", "Book matrix"],
  ...STATISTICS,
  ["reading-list", "Reading list"],
] as const;

const title = (page: Page) => page.getByRole("heading", { level: 1 });
// The page has landed once nothing of the turning one is left.
const expectLanded = async (page: Page, name: string) => {
  await expect(page.locator("[data-strip]")).toHaveCount(0);
  await expect(title(page)).toHaveText(name);
  await expect(title(page)).toBeFocused();
};

// Until React has the page, a key or a click does nothing, and the notebook the server
// sent is replaced, with its focus. CI's machines are slow enough for the tests to get there first.
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(title(page)).toBeVisible();
  await page.waitForFunction(() => Object.keys(document.querySelector("h1") ?? {}).some((key) => key.startsWith("__reactFiber$")));
}

// Every page's problems at once, rather than only the first's.
async function visit(page: Page, year: number, pages: readonly (readonly [string, string])[], check: (page: Page) => Promise<unknown>) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [path, name] of pages) {
    try {
      await open(page, `/journal/${year}/${path}`);
      await expect(title(page)).toHaveText(name);
      await check(page);
    } catch (error) {
      errors.push(`${year}/${path}: ${error instanceof Error ? error.message : error}`);
    }
  }
  expect(errors.join("\n\n")).toBe("");
}

const checkPage = async (page: Page) => {
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
};

test.describe("journal", () => {
  test.use({
    // biome-ignore lint/correctness/noEmptyPattern: Playwright needs the pattern
    storageState: async ({}, use, { project }) => use(journalAuthState(project.name)),
  });

  for (const [year, pages] of [
    [THIS_YEAR, THIS_YEARS],
    [LAST_YEAR, LAST_YEARS],
  ] as const) {
    const name = year === THIS_YEAR ? "this" : "last";

    test(`has every page of ${name} year's notebook`, async ({ page }) => {
      test.slow();
      await visit(page, year, pages, checkPage);
    });

    // 1280 by 800 zoomed to 200% is 640 by 400 to the page.
    for (const [size, viewport] of [
      ["at 320px", { width: 320, height: 640 }],
      ["zoomed to 200%", { width: 640, height: 400 }],
    ] as const) {
      test(`fits ${name} year's pages ${size}`, async ({ page }) => {
        test.slow();
        await page.setViewportSize(viewport);
        await visit(page, year, pages, expectNoSidewaysScroll);
      });
    }

    test(`goes through ${name} year's pages with Tab`, async ({ page }) => {
      test.slow();
      await visit(page, year, pages, async () => expect(await tabThrough(page)).toEqual([]));
    });
  }

  test("sends a section last year never used to its contents", async ({ page }) => {
    for (const path of ["reading-tracker", "challenges", "graveyard"]) {
      await open(page, `/journal/${LAST_YEAR}/${path}`);
      await expect(page).toHaveURL(new RegExp(`/journal/${LAST_YEAR}/contents$`));
    }
  });

  test("closes the notebook from any page, and opens it again on going back", async ({ page }) => {
    await open(page, `/journal/${LAST_YEAR}/reading-list`);
    await page.getByRole("button", { name: "Close notebook" }).press("Enter");
    await expect(page).toHaveURL(new RegExp(`/journal/${LAST_YEAR}$`));
    await expectLanded(page, "My year in books");
    await expect(page.getByRole("button", { name: "Close notebook" })).toHaveCount(0);
    await page.goBack();
    await expectLanded(page, "Reading list");
  });

  test("picks the book of the month", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/favorites`);
    const month = page.getByRole("button", { name: /: choose a book$/ });
    const name = (await month.locator(".sr-only").textContent())?.split(":")[0];
    await month.focus();
    await page.keyboard.press("Enter");
    // Read last year too, so it isn't offered.
    await expect(page.getByRole("dialog").getByRole("button", { name: "The Ninth Bell" })).toHaveCount(0);
    await expectAccessible(page);
    await page.getByRole("dialog").getByRole("button", { name: "The Tenth Bell" }).press("Enter");
    await expect(page.getByRole("button", { name: `${name}: The Tenth Bell` })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectAccessible(page);
  });

  test("fills last year's matrix, which has its book of the year", async ({ page }) => {
    await open(page, `/journal/${LAST_YEAR}/matrix`);
    const matrix = page.getByRole("grid", { name: `Matrix of ${LAST_YEAR}` });
    const chosen = matrix.getByRole("button", { name: "March, Glass Harbour, or July, The Ninth Bell: July" });
    await matrix.getByRole("button", { name: "March: Glass Harbour" }).focus();
    // The arrows move through the squares, and don't turn the page.
    await page.keyboard.press("ArrowDown");
    await expect(chosen).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(matrix.getByRole("button", { name: "March, Glass Harbour, or October, Winter Ledger: not chosen yet" })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`/journal/${LAST_YEAR}/matrix$`));
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Which did you like more?" });
    await expect(dialog).toContainText("2 left");
    await expectAccessible(page);
    await dialog.getByRole("button", { name: /Winter Ledger/ }).click();
    await expect(dialog).toContainText("1 left");
    // A click just after a pair shows is ignored, as meant for the one before.
    await page.waitForTimeout(400);
    await dialog.getByRole("button", { name: /The Ninth Bell/ }).click();
    await expect(dialog).toHaveCount(0);
    await expect(matrix.getByRole("button", { name: /: not chosen yet$/ })).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Wins", exact: true })).toBeVisible();
    await expectAccessible(page);
    await open(page, `/journal/${LAST_YEAR}/favorites`);
    await expect(page.getByRole("button", { name: "July: The Ninth Bell, the book of the year" })).toBeVisible();
    await expectAccessible(page);
  });

  test("writes an epitaph and removes it", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/graveyard`);
    const stone = page.getByRole("list", { name: "Graves" }).getByRole("button", { name: /^Winter Ledger/ });
    await stone.focus();
    await page.keyboard.press("Enter");
    await page.getByLabel("Epitaph").fill("Too cold to finish");
    await expect(page.getByRole("dialog")).toContainText("18/60");
    await expectAccessible(page);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Winter Ledger" })).toHaveCount(0);
    await expect(stone).toContainText("“Too cold to finish”");
    await expect(stone).toBeFocused();
    await expectAccessible(page);
    await stone.click();
    await page.getByLabel("Epitaph").fill("");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(stone).not.toContainText("“");
  });

  test("has a review for each finished book, from the first", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/reviews`);
    await expect(page).toHaveURL(/\/reviews\/[0-9a-f-]{36}$/);
    await expect(title(page)).toHaveText(/^Book review of /);
    await expectAccessible(page);
    await expectNoSidewaysScroll(page);
    const first = page.url();
    await page.getByRole("navigation", { name: "Pages" }).getByRole("button", { name: /^Next/ }).filter({ visible: true }).click();
    await expect(page).not.toHaveURL(first);
    await expect(title(page)).toHaveText(/^Book review of /);
  });

  test("writes a review on its sheet, asks before losing it, and removes it", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/reviews`);
    await expect(page).toHaveURL(/\/reviews\/[0-9a-f-]{36}$/);
    await page.getByRole("button", { name: "Write your thoughts" }).filter({ visible: true }).first().click();
    const field = page.getByRole("textbox", { name: "Your thoughts" });
    await expect(field).toBeFocused();
    await page.keyboard.type("Slow, then lovely");
    await page.getByRole("button", { name: "Bulleted list" }).click();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Keep writing" }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Thoughts", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Change your thoughts" }).filter({ visible: true }).click();
    await expect(page.getByRole("region", { name: "Your thoughts" }).getByRole("listitem")).toHaveText("Slow, then lovely");
    await expectAccessible(page);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(field).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Change your thoughts" })).toHaveCount(0);
  });

  test("lists the finished books, each opening its review and back", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/reading-list`);
    const lines = page.getByRole("list", { name: "Finished books" }).getByRole("link");
    await expect(lines).toHaveCount(2);
    await lines.filter({ hasText: "The Tenth Bell" }).press("Enter");
    await expect(page).toHaveURL(/\/reviews\/[0-9a-f-]{36}$/);
    await expect(title(page)).toHaveText(/^Book review of The Tenth Bell/);
    await page.getByRole("button", { name: "Reading list", exact: true }).filter({ visible: true }).first().click();
    await expect(page).toHaveURL(/\/reading-list$/);
    await expect(lines.filter({ hasText: "The Tenth Bell" })).toBeFocused();
  });

  test("opens a finished book's review from an author's drawer, which closes", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/authors`);
    await page.getByRole("list", { name: /^Authors/ }).getByRole("button").first().click();
    await page.getByRole("dialog").getByRole("link").first().click();
    await expect(page).toHaveURL(/\/reviews\/[0-9a-f-]{36}$/);
    await expect(title(page)).toHaveText(/^Book review of /);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  for (const year of [THIS_YEAR, LAST_YEAR]) {
    test(`opens ${year === THIS_YEAR ? "this" : "last"} year's notebook and closes it`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await open(page, `/journal/${year}`);
      await expect(title(page)).toHaveText("My year in books");
      await expectAccessible(page);

      await page.getByRole("button", { name: "Next: Contents" }).click();
      await expectLanded(page, "Contents");
      await expect(page).toHaveURL(new RegExp(`/journal/${year}/contents$`));
      await expect(page.getByRole("region", { name: "Contents" })).toContainText(String(year));
      await expectAccessible(page);

      await page.keyboard.press("ArrowLeft");
      await expectLanded(page, "My year in books");
      await expect(page).toHaveURL(new RegExp(`/journal/${year}$`));
      await expect(page.getByRole("region", { name: "Contents" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("has the TBR tracker, on this year's page and on its own address", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/contents`);
    await page.getByRole("link", { name: "TBR tracker" }).first().click();
    await expectLanded(page, "TBR tracker");
    await expect(page.getByRole("row", { name: /^December/ }).first()).toBeVisible();
    await expectAccessible(page);
    await open(page, `/journal/${THIS_YEAR}/tbr/2`);
    await expect(title(page)).toHaveText("Ebook TBR");
    await expectAccessible(page);
    // Nothing was on it last year, so that notebook doesn't have it.
    await open(page, `/journal/${LAST_YEAR}/tbr`);
    await expect(title(page)).toHaveText("Contents");
    await expect(page.getByRole("link", { name: "TBR tracker" })).toHaveCount(0);
  });

  test("adds a series to the tracker, changes it and removes it", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/series`);
    await page.getByRole("button", { name: "Add a series" }).click();
    await expectAccessible(page);
    await page.getByLabel(/^Name/).fill("Harry Potter");
    await page.getByRole("button", { name: "Choose books" }).click();
    await expect(page.getByRole("checkbox").first()).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByLabel(/^Number of books/).fill("7");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("list", { name: "Harry Potter: 7 books, 0 chosen, 0 read" })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Choose books for Harry Potter" }).click();
    await page.getByRole("checkbox").first().click();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("list", { name: /^Harry Potter: 7 books, 1 chosen/ })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Edit Harry Potter" }).click();
    await page.getByLabel(/^Number of books/).fill("8");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("list", { name: /^Harry Potter: 8 books, 1 chosen/ })).toBeVisible();
    await page.getByRole("button", { name: "Edit Harry Potter" }).click();
    await page.getByRole("button", { name: "Remove series" }).click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.getByText("Which series are you following this year?")).toBeVisible();
  });

  test("brings last year's unfinished series to an empty tracker", async ({ page }) => {
    await open(page, `/journal/${LAST_YEAR}/series`);
    // A year that's over is only to look at.
    await expect(page.getByRole("list", { name: /^Discworld: 5 books/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add a series" })).toHaveCount(0);
    await expectAccessible(page);
    await open(page, `/journal/${THIS_YEAR}/series`);
    await expectAccessible(page);
    await page.getByRole("button", { name: `Bring 1 unfinished from ${LAST_YEAR}` }).click();
    await expect(page.getByRole("list", { name: /^Discworld: 5 books/ })).toBeVisible();
    await page.getByRole("button", { name: "Edit Discworld" }).click();
    await page.getByRole("button", { name: "Remove series" }).click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.getByText("Which series are you following this year?")).toBeVisible();
  });

  test("shows how much was read each day in the reading tracker", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/reading-tracker`);
    await expect(title(page)).toHaveText("Reading tracker");
    await expectAccessible(page);
  });

  test("has the mosaic's key, and its squares", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/mosaic`);
    await expect(title(page)).toHaveText("Reading mosaic");
    await expectAccessible(page);
    await open(page, `/journal/${THIS_YEAR}/mosaic/2`);
    await expect(title(page)).toHaveText("Reading mosaic, page 2");
    await expect(page.getByLabel(/^Mosaic of/)).toBeVisible();
    await expectAccessible(page);
  });

  test("has the year's books on the Booktris board", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/booktris`);
    await expect(title(page)).toHaveText("Booktris");
    // The list itself has no height: its pieces are placed over the drawing.
    const pieces = page.getByRole("list", { name: `Booktris of ${THIS_YEAR}: 2 books finished` }).getByRole("button");
    await expect(pieces).toHaveCount(2);
    for (const piece of await pieces.all()) await expect(piece).toBeVisible();
    await expectAccessible(page);
  });

  test("offers the challenges", async ({ page }) => {
    await open(page, `/journal/${THIS_YEAR}/challenges`);
    await expect(title(page)).toHaveText("Reading challenges");
    await expect(page.getByRole("button", { name: "Alphabet challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Trope challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Bingo challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Author challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Genre challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Custom challenge Start" })).toBeVisible();
    await expectAccessible(page);
  });

  for (const [kind, start] of [
    ["alphabet", async (page: Page) => page.getByRole("button", { name: "Alphabet challenge Start" }).click()],
    [
      "trope",
      async (page: Page) => {
        await page.getByRole("button", { name: "Trope challenge Start" }).click();
        await expect(page.getByRole("menuitem").first()).toBeVisible();
        // A menu opens outside the landmarks, as it should.
        await expectAccessible(page, ["region"]);
        await page.getByRole("menuitem").first().click();
      },
    ],
    [
      "bingo",
      async (page: Page) => {
        await page.getByRole("button", { name: "Bingo challenge Start" }).click();
        const dialog = page.getByRole("dialog", { name: "Your bingo card" });
        await expect(dialog).toContainText(/Your TBR can fill/);
        await expectAccessible(page);
        await dialog.getByRole("button", { name: "Start" }).click();
      },
    ],
  ] as const) {
    test(`starts the ${kind} challenge and removes it`, async ({ page }) => {
      await open(page, `/journal/${THIS_YEAR}/challenges`);
      await start(page);
      await expect(page).toHaveURL(new RegExp(`/journal/${THIS_YEAR}/challenges/2$`));
      await expect(page.locator("[data-strip]")).toHaveCount(0);
      await checkPage(page);
      await page.getByRole("button", { name: /^Remove the .+ challenge$/ }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await expectAccessible(page);
      await page.getByRole("button", { name: "Remove", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/journal/${THIS_YEAR}/challenges$`));
    });
  }

  test("moves nothing with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, LAST_YEAR, LAST_YEARS, async () => {
      const moving = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => Number(animation.effect?.getComputedTiming().duration ?? 0) > 1)
          .map((animation) => (animation as CSSAnimation).animationName ?? "transition"),
      );
      expect(moving).toEqual([]);
    });
  });

  test("changes the page at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, `/journal/${THIS_YEAR}`);
    await page.getByRole("button", { name: "Next: Contents" }).click();
    await expectLanded(page, "Contents");
  });

  test("draws the open page and saves it as an image", async ({ page }) => {
    test.slow();
    // Downloaded on the phone too, where the test can't answer the sharing sheet.
    await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: undefined }));
    await open(page, `/journal/${THIS_YEAR}/graveyard`);
    await page.getByRole("button", { name: "Save pages as images" }).click();
    const dialog = page.getByRole("dialog", { name: "Save pages as images" });
    await expect(dialog.getByRole("button", { name: "DNF graveyard", pressed: true }).locator("img")).toBeVisible({ timeout: 30_000 });
    await expect(dialog.getByText("Every page is ready")).toBeVisible({ timeout: 60_000 });
    await expect(dialog.getByText("couldn’t be drawn")).toHaveCount(0);
    await expectAccessible(page);
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Save 1 image" }).click();
    expect((await download).suggestedFilename()).toBe(`inkwell-${THIS_YEAR}-graveyard-post.png`);
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("journal of a new reader", () => {
  test.use({ storageState: NEW_AUTH_STATE });

  test("has every page, empty", async ({ page }) => {
    test.slow();
    await visit(page, THIS_YEAR, THIS_YEARS, checkPage);
  });

  test("has only this year", async ({ page }) => {
    await open(page, "/journal");
    await expect(page).toHaveURL(new RegExp(`/journal/${THIS_YEAR}$`));
    await expect(title(page)).toHaveText("My year in books");
    const response = await page.goto(`/journal/${LAST_YEAR}`);
    expect(response?.status()).toBe(404);
  });
});
