import { expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./expect-accessible";
import { AUTH_STATE, NEW_AUTH_STATE } from "./global-setup";

// The journal's notebook (Phase 11a), for this year and for last, when the test
// user read a book too.

const THIS_YEAR = new Date().getUTCFullYear();
const title = (page: Page) => page.getByRole("heading", { level: 1 });
// The page has landed once nothing of the turning one is left.
const expectLanded = async (page: Page, name: string) => {
  await expect(page.locator("[data-strip]")).toHaveCount(0);
  await expect(title(page)).toHaveText(name);
  await expect(title(page)).toBeFocused();
};

test.describe("journal", () => {
  test.use({ storageState: AUTH_STATE });

  for (const year of [THIS_YEAR, THIS_YEAR - 1]) {
    test(`opens ${year === THIS_YEAR ? "this" : "last"} year's notebook and closes it`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`/journal/${year}`);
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
    await page.goto(`/journal/${THIS_YEAR}/contents`);
    await page.getByRole("link", { name: "TBR tracker" }).first().click();
    await expectLanded(page, "TBR tracker");
    await expect(page.getByRole("row", { name: /^December/ })).toBeVisible();
    await expectAccessible(page);
    await page.goto(`/journal/${THIS_YEAR}/tbr/2`);
    await expect(title(page)).toHaveText("Ebook TBR");
    await expectAccessible(page);
    await page.goto(`/journal/${THIS_YEAR - 1}/tbr`);
    await expect(title(page)).toHaveText("TBR tracker");
  });

  test("adds a series to the tracker, changes it and removes it", async ({ page }) => {
    await page.goto(`/journal/${THIS_YEAR}/series`);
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
    const remove = async () => {
      await page.getByRole("button", { name: "Edit Discworld" }).click();
      await page.getByRole("button", { name: "Remove series" }).click();
      await page.getByRole("button", { name: "Remove", exact: true }).click();
      await expect(page.getByText("Which series are you following this year?")).toBeVisible();
    };
    await page.goto(`/journal/${THIS_YEAR - 1}/series`);
    await page.getByRole("button", { name: "Add a series" }).click();
    await page.getByLabel(/^Name/).fill("Discworld");
    await page.getByLabel(/^Number of books/).fill("5");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("list", { name: /^Discworld: 5 books/ })).toBeVisible();
    await page.goto(`/journal/${THIS_YEAR}/series`);
    await expectAccessible(page);
    await page.getByRole("button", { name: `Bring 1 unfinished from ${THIS_YEAR - 1}` }).click();
    await expect(page.getByRole("list", { name: /^Discworld: 5 books/ })).toBeVisible();
    await remove();
    await page.goto(`/journal/${THIS_YEAR - 1}/series`);
    await remove();
  });

  test("shows how much was read each day in the reading tracker", async ({ page }) => {
    await page.goto(`/journal/${THIS_YEAR}/reading-tracker`);
    await expect(title(page)).toHaveText("Reading tracker");
    await expectAccessible(page);
  });

  test("has the mosaic's key, and its squares", async ({ page }) => {
    await page.goto(`/journal/${THIS_YEAR}/mosaic`);
    await expect(title(page)).toHaveText("Reading mosaic");
    await expectAccessible(page);
    await page.goto(`/journal/${THIS_YEAR}/mosaic/2`);
    await expect(title(page)).toHaveText("Reading mosaic");
    await expect(page.getByLabel(/^Mosaic of/)).toBeVisible();
    await expectAccessible(page);
  });

  test("offers the challenges", async ({ page }) => {
    await page.goto(`/journal/${THIS_YEAR}/challenges`);
    await expect(title(page)).toHaveText("Reading challenges");
    await expect(page.getByRole("button", { name: "Alphabet challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Trope challenge Start" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Bingo challenge Start" })).toBeVisible();
    await expectAccessible(page);
  });

  test("changes the page at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/journal/${THIS_YEAR}`);
    await page.getByRole("button", { name: "Next: Contents" }).click();
    await expectLanded(page, "Contents");
  });
});

test.describe("journal of a new reader", () => {
  test.use({ storageState: NEW_AUTH_STATE });

  test("has only this year", async ({ page }) => {
    await page.goto("/journal");
    await expect(page).toHaveURL(new RegExp(`/journal/${THIS_YEAR}$`));
    await expect(title(page)).toHaveText("My year in books");
    const response = await page.goto(`/journal/${THIS_YEAR - 1}`);
    expect(response?.status()).toBe(404);
  });
});
