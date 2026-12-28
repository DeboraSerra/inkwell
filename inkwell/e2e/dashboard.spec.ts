import { expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./expect-accessible";
import { AUTH_STATE, NEW_AUTH_STATE } from "./global-setup";

// Every section of the dashboard, with a library and for a new reader (Phase 9f).

const SECTIONS = [
  "Currently reading",
  "Reading goals",
  "Reading calendar",
  "Books finished by month",
  "Books finished by format",
  "Most read genres",
  "Most read authors",
  "Total pages",
];

const section = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

// Each section streams in on its own, over a skeleton with the same heading.
async function openDashboard(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  for (const name of SECTIONS) await expect(section(page, name)).toBeVisible();
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  return errors;
}

const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.locator("main").evaluate((main) => main.scrollWidth - main.clientWidth)).toBeLessThanOrEqual(1);

test.describe("dashboard with a library", () => {
  test.use({ storageState: AUTH_STATE });

  test("shows every section", async ({ page }) => {
    const errors = await openDashboard(page);
    await expect(section(page, "Currently reading").getByRole("button", { name: /Glass Harbour/ })).toBeVisible();
    await expect(section(page, "Most read authors")).toContainText("Arun Mehta");
    await expect(section(page, "Total pages")).toContainText("900 pages");
    await expect(page.getByText(/^No books finished/)).toHaveCount(0);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });

  test("opens a book's details from the book being read", async ({ page }) => {
    await openDashboard(page);
    const book = section(page, "Currently reading").getByRole("button", { name: /Glass Harbour/ });
    await book.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Open book details" }).press("Enter");
    await expect(page.getByRole("heading", { name: "Glass Harbour" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Actions for / })).toBeVisible();
  });

  test("keeps an audiobook's times on one line with the way it's tracked", async ({ page }) => {
    await openDashboard(page);
    const reading = section(page, "Currently reading");
    // The other project may have logged today first, on the same library.
    const readToday = reading.getByRole("button", { name: "I read today" });
    if (await readToday.isVisible()) await readToday.click();
    // Open already when the book was tracked before.
    const track = reading.getByRole("button", { name: "Track progress" });
    await expect(track).toBeVisible();
    if ((await track.getAttribute("aria-expanded")) !== "true") await track.click();
    const trackBy = reading.getByRole("combobox", { name: "Track by" });
    await trackBy.click();
    await page.getByRole("option", { name: "Time remaining" }).click();
    // It fades out, and what is still open fails the accessibility check below.
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(reading.getByLabel("Hours remaining")).toBeVisible();
    const times = await reading.getByRole("group", { name: "Progress" }).boundingBox();
    const select = await trackBy.boundingBox();
    expect(Math.abs((times?.y ?? 0) - (select?.y ?? Number.POSITIVE_INFINITY))).toBeLessThan(2);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });

  test("rolls a die for a TBR book", async ({ page }) => {
    await page.goto("/librarian");
    await page.getByRole("button", { name: "Choose the books" }).click();
    for (const title of [/The Quiet Orchard/, /Salt and Lanterns/]) await page.getByRole("checkbox", { name: title }).click();
    await page.getByRole("button", { name: "Put them on the die" }).click();
    await page.getByRole("button", { name: "Roll the die" }).click();
    // Up to two empty numbers come first, each with its own roll.
    await expect(page.getByRole("button", { name: "Roll again" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Start reading" })).toBeInViewport();
    await expectAccessible(page);
  });
});

test.describe("dashboard of a new reader", () => {
  test.use({ storageState: NEW_AUTH_STATE });

  test("shows every section empty", async ({ page }) => {
    const errors = await openDashboard(page);
    await expect(section(page, "Currently reading").getByRole("button", { name: /^Add a book/ })).toBeVisible();
    for (const name of ["Books finished by format", "Most read genres", "Total pages"]) await expect(section(page, name)).toContainText("No books finished");
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });

  test("the Librarian says what it needs", async ({ page }) => {
    await page.goto("/librarian");
    await expect(section(page, "Roll the dice")).toContainText("at least 2 books on your TBR");
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
});
