import { expect, type Page, test } from "@playwright/test";
import { expectAccessible } from "./expect-accessible";
import { AUTH_STATE, PRIVATE_DOCUMENT } from "./global-setup";

// The public home page (F32). What moves, and how, is checked by eye: here books and the
// journal just open, as they do with reduced motion.

// Each window shape has a room of its own, and the other one is hidden.
const books = (page: Page) => page.getByRole("list", { name: "Books on the shelves" }).locator("li:not([inert]) button").filter({ visible: true });
const journal = (page: Page) => page.getByRole("button", { name: "Open the example reading journal" }).filter({ visible: true });

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: "reduce" });

  test("shows the library, and never a private document", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/");
    await expect(books(page).first()).toBeVisible();
    expect(await page.content()).not.toContain(PRIVATE_DOCUMENT);
    await expectAccessible(page);
  });

  test("opens a book with the keyboard, and Escape puts it back", async ({ page }) => {
    await page.goto("/");
    const book = books(page).first();
    const name = await book.getAttribute("aria-label");
    await book.focus();
    await page.keyboard.press("Enter");
    const open = page.getByRole("dialog");
    await expect(open).toContainText("A lighthouse keeper finds a library under the sea.");
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(open).toBeHidden();
    await expect(page.getByRole("button", { name: name ?? "", exact: true }).filter({ visible: true })).toBeFocused();
  });

  test("opens the example journal, and Escape puts it back", async ({ page }) => {
    await page.goto("/");
    await journal(page).focus();
    await page.keyboard.press("Enter");
    const open = page.getByRole("dialog", { name: "An example reading journal" });
    await expect(open.getByRole("heading", { name: "Contents" }).first()).toBeVisible();
    await expect(page).toHaveURL("/");
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(open).toBeHidden();
    await expect(journal(page)).toBeFocused();
  });

  test("leads to creating an account", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
    await expect(page).toHaveTitle("Create an account · Inkwell");
  });

  test("only the home page and the privacy policy are for search engines", async ({ page }) => {
    const robots = page.locator('meta[name="robots"]');
    for (const [path, content] of [["/", "index"], ["/privacy", "index"], ["/login", "noindex"]] as const) {
      await page.goto(path);
      await expect(robots).toHaveAttribute("content", content);
    }
  });

  test("shared links have the page's own title, and the library's picture", async ({ page }) => {
    for (const [path, title] of [["/", "Inkwell · Your reading journal"], ["/privacy", "Privacy · Inkwell"], ["/login", "Sign in · Inkwell"]] as const) {
      await page.goto(path);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
      const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
      const response = await page.request.get(new URL(picture ?? "").pathname);
      expect(response.headers()["content-type"]).toBe("image/jpeg");
    }
  });
});

test.describe("with motion", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the movement can be paused, and stays so", async ({ page }) => {
    await page.goto("/");
    const moving = () => page.evaluate(() => document.getAnimations().some((animation) => animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY && animation.playState === "running"));
    expect(await moving()).toBe(true);
    await page.getByRole("button", { name: "Pause the movement" }).click();
    await expect(page.getByRole("button", { name: "Play the movement" })).toBeVisible();
    expect(await moving()).toBe(false);
    await page.reload();
    await expect(page.getByRole("button", { name: "Play the movement" })).toBeVisible();
    expect(await moving()).toBe(false);
  });
});

test.describe("with an expired cookie", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("goes to sign in, and not round in circles", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "__session", value: "expired", url: baseURL ?? "" }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  });
});

test.describe("signed in", () => {
  test.use({ storageState: AUTH_STATE });

  test("shows the dashboard", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeAttached();
    await expect(journal(page)).toHaveCount(0);
  });
});
