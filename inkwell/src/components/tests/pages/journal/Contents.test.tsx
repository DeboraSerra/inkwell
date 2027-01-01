import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Contents } from "@/components/pages/journal/Contents";
import { JOURNAL_SECTIONS, journalPages } from "@/lib/journal-pages";
import { expectAccessible } from "../../a11y";

it("lists only the sections the journal has, numbered without the others", () => {
  const sections = JOURNAL_SECTIONS.filter(({ slug }) => slug === "booktris" || slug === "matrix");
  render(<Contents pages={journalPages(2027, sections)} />);
  expect(screen.getAllByRole("link").map((link) => [link.getAttribute("href"), link.textContent?.trim().at(-1)])).toEqual([
    ["/journal/2027/booktris", "2"],
    ["/journal/2027/matrix", "3"],
  ]);
});

it("links to the settings when every section is turned off", async () => {
  render(<Contents pages={journalPages(2027, [])} />);
  expect(screen.getByRole("link", { name: "Choose what your journal has" }).getAttribute("href")).toBe("/settings?tab=journal");
  expect(screen.queryByRole("list")).toBeNull();
  await expectAccessible();
});
