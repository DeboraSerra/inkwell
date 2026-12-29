import { expect, type Page } from "@playwright/test";

// Checks used by more than one browser test.

const MAX_TABS = 150;

// Tabs through the page from the top until focus leaves it. Each stop must be
// on screen and drawn differently from the unfocused element (an outline, a
// ring or another background); a page that never lets go of focus is a trap.
export async function tabThrough(page: Page) {
  const problems: string[] = [];
  const seen = new Set<string>();
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>("main button")) element.dataset.unfocused = getComputedStyle(element).backgroundColor;
  });
  for (let press = 0; press < MAX_TABS; press++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const name = (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40);
      const label = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""} "${name}"`;
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const outline = style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
      const ring = style.boxShadow !== "none";
      const before = element instanceof HTMLElement ? element.dataset.unfocused : undefined;
      const filled = before !== undefined && before !== style.backgroundColor;
      return { label, onScreen: box.width > 0 && box.height > 0, indicated: outline || ring || filled };
    });
    if (!stop) return problems;
    if (seen.has(stop.label)) continue;
    seen.add(stop.label);
    if (!stop.onScreen) problems.push(`${stop.label}: focused but not on screen`);
    if (!stop.indicated) problems.push(`${stop.label}: no visible focus indicator`);
  }
  problems.push(`focus never left the page after ${MAX_TABS} Tabs (a keyboard trap?)`);
  return problems;
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll("main")]
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map((element) => `${element.tagName.toLowerCase()}: ${element.scrollWidth}px wide in ${element.clientWidth}px`),
  );
  expect(overflow, "content wider than the screen").toEqual([]);
}
