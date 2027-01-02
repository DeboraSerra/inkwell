import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TotalPages, TotalPagesSkeleton } from "@/components/pages/dashboard/TotalPages";
import { requireUser } from "@/server/auth/auth.guard";
import { currentYear } from "@/server/goals/goal.rules";
import { getPageTotal } from "@/server/stats/stats.service";
import type { ListedBook, PageTotal } from "@/types/stats.type";
import { expectAccessible } from "../../a11y";

const YEAR = currentYear(new Date());

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getPageTotal: vi.fn() }));

const book = (id: string, title: string): ListedBook => ({ id, title, coverUrl: null });
const show = async (total: PageTotal, year = YEAR) => {
  vi.mocked(getPageTotal).mockResolvedValue(total);
  render(await TotalPages({ year, className: "col-span-12" }));
  return within(screen.getByRole("region", { name: "Total pages" }));
};
const text = () => screen.queryAllByRole("paragraph").map(({ textContent }) => textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("TotalPages", () => {
  it("writes the year's total with its thousands separator", async () => {
    await show({ finished: 40, pages: 12480, missing: [] });
    expect(screen.queryByRole("button")).toBeNull();
    expect(getPageTotal).toHaveBeenCalledWith("user-1", YEAR);
    expect(text()).toEqual(["12,480 pages so far this year"]);
    await expectAccessible();
  });

  it("opens the list of the books missing from it, each linking to its page", async () => {
    await show({ finished: 5, pages: 900, missing: [book("d", "Dune"), book("e", "Emma")] }, YEAR - 1);
    expect(text()).toEqual([`900 pages in ${YEAR - 1}`]);
    await expectAccessible();
    await userEvent.click(screen.getByRole("button", { name: "+2 missing a page count" }));
    const list = within(await screen.findByRole("dialog", { name: "No page count - 2 books" }));
    expect(list.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Dune", "/books/d"],
      ["Emma", "/books/e"],
    ]);
    await expectAccessible();
  });

  it("is zero when no book has a page count", async () => {
    await show({ finished: 1, pages: 0, missing: [book("d", "Dune")] });
    expect(text()).toEqual(["0 pages so far this year"]);
    await userEvent.click(screen.getByRole("button", { name: "+1 missing a page count" }));
    expect(await screen.findByRole("dialog", { name: "No page count - 1 book" })).toBeTruthy();
  });

  it("says when no book was finished", async () => {
    await show({ finished: 0, pages: 0, missing: [] });
    expect(text()).toEqual(["0 pages so far this year", "No books finished this year yet."]);
    await expectAccessible();
  });

  it("has a skeleton in the same place", () => {
    render(<TotalPagesSkeleton className='col-span-12' />);
    expect(screen.getByRole("region", { name: "Total pages" }).className).toContain("col-span-12");
  });
});
