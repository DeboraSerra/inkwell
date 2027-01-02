import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JOURNAL_SECTIONS } from "@/lib/journal-pages";
import { Content } from "@/components/layout/Sidebar/Content";
import { SidebarProvider } from "@/components/ui/sidebar";
import { withSidebar } from "../sidebar-wrapper";
import { expectAccessible } from "../../a11y";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("next/link", () => ({ default: (props: Record<string, unknown>) => <a {...props} /> }));

const JOURNALS = [{ year: 2024, hidden: ["series", "challenges"] }, { year: 2026, hidden: [] }];
const show = () => render(<Content journals={JOURNALS} />, { wrapper: withSidebar });
const year = (name: string) => screen.getByRole("button", { name });
const openYears = () => screen.queryAllByRole("button", { expanded: true }).map((button) => button.textContent);

beforeEach(() => {
  pathname = "/";
  vi.unstubAllEnvs();
  // Every section, built or not.
  vi.stubEnv("NODE_ENV", "development");
});

describe("Sidebar Content", () => {
  it("links the shelves and the add page", async () => {
    show();
    expect(screen.getByRole("link", { name: "Shelves" }).getAttribute("href")).toBe("/books/shelves");
    expect(screen.getByRole("link", { name: "Add new book" }).getAttribute("href")).toBe("/books/new");
    expect(screen.getByRole("link", { name: "Librarian" }).getAttribute("href")).toBe("/librarian");
    await expectAccessible();
  });

  it("folds each year's notebook, and opens its pages", async () => {
    const user = userEvent.setup();
    show();
    const list = within(screen.getByRole("list", { name: "Journals" }));
    expect(list.getAllByRole("button").map((button) => button.textContent)).toEqual(["2024", "2026"]);
    expect(list.queryByRole("link")).toBeNull();
    await user.click(year("2024"));
    expect(year("2024").getAttribute("aria-expanded")).toBe("true");
    expect(year("2026").getAttribute("aria-expanded")).toBe("false");
    expect(list.getAllByRole("link")).toHaveLength(15);
    expect(list.queryByRole("link", { name: "Series tracker" })).toBeNull();
    expect(list.queryByRole("link", { name: "Reading challenges" })).toBeNull();
    expect(list.getByRole("link", { name: "Cover" }).getAttribute("href")).toBe("/journal/2024");
    expect(list.getByRole("link", { name: "Contents" }).getAttribute("href")).toBe("/journal/2024/contents");
    expect(list.getByRole("link", { name: "Reading mosaic" }).getAttribute("href")).toBe("/journal/2024/mosaic");
    await expectAccessible();
  });

  it("unfolds the notebook the reader is in and marks its page", async () => {
    const user = userEvent.setup();
    const { rerender } = show();
    pathname = "/journal/2026/reviews/3";
    rerender(<Content journals={JOURNALS} />);
    expect(year("2024").getAttribute("aria-expanded")).toBe("false");
    const current = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual(["Book reviews"]);
    // It can still be folded.
    await user.click(year("2026"));
    expect(year("2026").getAttribute("aria-expanded")).toBe("false");
  });

  it("has only one year unfolded, or none, and keeps the focus on the one pressed", async () => {
    const user = userEvent.setup();
    show();
    await user.click(year("2024"));
    year("2026").focus();
    await user.keyboard("{Enter}");
    expect(openYears()).toEqual(["2026"]);
    expect(document.activeElement).toBe(year("2026"));
    await expectAccessible();
    await user.keyboard(" ");
    expect(openYears()).toEqual([]);
    expect(document.activeElement).toBe(year("2026"));
  });

  it("unfolds the year the reader goes to, and folds the one they leave", async () => {
    const user = userEvent.setup();
    pathname = "/journal/2024/mosaic";
    const { rerender } = show();
    const go = (path: string) => {
      pathname = path;
      rerender(<Content journals={JOURNALS} />);
    };
    expect(openYears()).toEqual(["2024"]);
    go("/journal/2026");
    expect(openYears()).toEqual(["2026"]);
    // Turning its pages leaves what the reader opened since.
    await user.click(year("2024"));
    go("/journal/2026/contents");
    expect(openYears()).toEqual(["2024"]);
    go("/books/shelves");
    expect(openYears()).toEqual(["2024"]);
    go("/journal/2026");
    expect(openYears()).toEqual(["2026"]);
  });

  it("has a small notebook for each year while collapsed", async () => {
    pathname = "/journal/2026/reviews";
    render(
      <SidebarProvider defaultOpen={false}>
        <Content journals={JOURNALS} />
      </SidebarProvider>,
    );
    const links = within(screen.getByRole("list", { name: "Journals" })).getAllByRole("link");
    expect(links.map((link) => [link.getAttribute("aria-label"), link.textContent, link.getAttribute("href")])).toEqual([
      ["Journal 2024", "24", "/journal/2024"],
      ["Journal 2026", "26", "/journal/2026"],
    ]);
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual([null, "true"]);
    await expectAccessible();
  });

  it("has only the sections that are built, once deployed", () => {
    vi.stubEnv("NODE_ENV", "production");
    pathname = "/journal/2026";
    show();
    expect(within(screen.getByRole("list", { name: "Journals" })).getAllByRole("link").map((link) => link.textContent)).toEqual(["Cover", "Contents", ...JOURNAL_SECTIONS.filter(({ isBuilt }) => isBuilt).map(({ title }) => title)]);
  });
});
