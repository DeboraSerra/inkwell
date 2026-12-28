import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { A11Y_ALLOWLIST } from "./a11y-allowlist";

// WCAG 2.2 A and AA, plus axe's best practices for landmarks and headings,
// which a component rendered alone in jsdom can't be checked for.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

export async function expectAccessible(page: Page) {
  // Colors are measured wrong on something still fading in.
  await page.evaluate(async () => {
    const ending = document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
    await Promise.allSettled(ending.map((animation) => animation.finished));
  });
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const allowed = (rule: string, target: string) =>
    A11Y_ALLOWLIST.some((entry) => entry.rule === rule && target.startsWith(entry.target));
  const open = violations
    .map((violation) => ({ ...violation, nodes: violation.nodes.filter((node) => !allowed(violation.id, node.target.join(" "))) }))
    .filter((violation) => violation.nodes.length > 0);
  const found = open.map((violation) =>
    [`${violation.id}: ${violation.help}`, ...violation.nodes.map((node) => `  ${node.target.join(" ")}  ${node.html}\n    ${node.failureSummary?.replaceAll("\n", " ") ?? ""}`)].join("\n"),
  );
  expect(found.join("\n\n"), "axe found accessibility violations").toBe("");
}
