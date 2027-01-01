import { expect, type Locator, type Page, test } from "@playwright/test";
import { AUTH_STATE } from "./global-setup";
import { expectNoSidewaysScroll, tabThrough } from "./page-checks";

// The parts of the manual pass a browser can check (Phase 8d): Tab never gets
// stuck and always shows where it is, Escape closes what opened and gives focus
// back, nothing scrolls sideways at 320px, and reduced motion stops animations.
// VoiceOver and browser zoom stay manual (docs/plan/phase-8-accessibility-tests.md).

const PAGES = ["/", "/books/shelves?shelf=tbr", "/books/new", "/librarian", "/journal", "/settings"];
const PUBLIC_PAGES = ["/", "/login", "/privacy"];

const openShelf = async (page: Page) => {
  await page.goto("/books/shelves?shelf=tbr");
  await expect(page.getByRole("button", { name: /^Actions for / }).first()).toBeVisible();
};

// A book's page, the first card's.
const openBookPage = async (page: Page) => {
  await openShelf(page);
  // By the card's address: a click on the card itself could land on a pill.
  const href = await page.locator("[data-shelf-card] a").first().getAttribute("href");
  await page.goto(href ?? "/");
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeVisible();
};

const waitForPage = async (page: Page, path: string) => {
  if (path.startsWith("/books/shelves")) await expect(page.getByRole("button", { name: /^Actions for / }).first()).toBeVisible();
  else await expect(page.getByRole("heading").first()).toBeVisible();
};

async function expectEscapeCloses(page: Page, trigger: Locator, popup: Locator) {
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
}

test.describe("keyboard, signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of PUBLIC_PAGES) {
    test(`Tab through ${path}`, async ({ page }) => {
      await page.goto(path);
      await waitForPage(page, path);
      expect(await tabThrough(page)).toEqual([]);
    });
  }
});

test.describe("keyboard, signed in", () => {
  test.use({ storageState: AUTH_STATE });

  for (const path of PAGES) {
    test(`Tab through ${path}`, async ({ page }) => {
      await page.goto(path);
      await waitForPage(page, path);
      expect(await tabThrough(page)).toEqual([]);
    });
  }

  test("Escape closes the shelf's popups and gives focus back", async ({ page }) => {
    await openShelf(page);
    await expectEscapeCloses(page, page.getByRole("button", { name: /^Filter books/ }), page.getByRole("dialog", { name: "Filter books" }));
    await expectEscapeCloses(page, page.getByRole("button", { name: "Sort books" }), page.getByRole("menu"));
    await expectEscapeCloses(page, page.getByRole("button", { name: /^Actions for / }).first(), page.getByRole("menu"));
    await expectEscapeCloses(page, page.getByRole("combobox", { name: "Books per page" }), page.getByRole("listbox"));
  });

  test("Escape closes the edit dialog and gives focus back to the card's menu", async ({ page }) => {
    await openShelf(page);
    const actions = page.getByRole("button", { name: /^Actions for / }).first();
    await actions.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name: "Edit" }).press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(actions).toBeFocused();
  });

  test("Tab through a book's page", async ({ page }) => {
    await openBookPage(page);
    expect(await tabThrough(page)).toEqual([]);
  });

  test("Escape closes a book page's actions and gives focus back", async ({ page }) => {
    await openBookPage(page);
    // The edition has its own, further down.
    await expectEscapeCloses(page, page.getByRole("button", { name: /^Actions for (?!the edition )/ }), page.getByRole("menu"));
  });

  test("a book's page doesn't scroll sideways at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openBookPage(page);
    await expectNoSidewaysScroll(page);
  });

  test("Escape closes the scan menu on the add page", async ({ page }) => {
    await page.goto("/books/new");
    await expectEscapeCloses(page, page.getByRole("button", { name: "Scan barcode" }), page.getByRole("menu"));
  });

  test("Escape closes the account menu, or the phone's drawer", async ({ page }, testInfo) => {
    await page.goto("/");
    if (testInfo.project.name === "phone") {
      await expectEscapeCloses(page, page.getByRole("button", { name: "More" }), page.getByRole("dialog"));
    } else {
      await expectEscapeCloses(page, page.getByRole("button", { name: /Ada Reader/ }), page.getByRole("menu"));
    }
  });
});

for (const [signedIn, paths] of [[true, PAGES], [false, PUBLIC_PAGES]] as const) {
  test.describe(`reflow at 320px, signed ${signedIn ? "in" : "out"}`, () => {
    test.use({ storageState: signedIn ? AUTH_STATE : { cookies: [], origins: [] }, viewport: { width: 320, height: 640 } });

    for (const path of paths) {
      test(path, async ({ page }) => {
        await page.goto(path);
        await waitForPage(page, path);
        await expectNoSidewaysScroll(page);
      });
    }
  });
}

test.describe("reduced motion", () => {
  test.use({ storageState: AUTH_STATE, reducedMotion: "reduce" });

  test("dialogs and popovers open without animating", async ({ page }) => {
    await openShelf(page);
    const moving = () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => Number(animation.effect?.getComputedTiming().duration ?? 0) > 1)
          .map((animation) => (animation as CSSAnimation).animationName ?? "transition"),
      );
    await page.getByRole("button", { name: /^Filter books/ }).click();
    expect(await moving()).toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Actions for / }).first().click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    expect(await moving()).toEqual([]);
  });
});
