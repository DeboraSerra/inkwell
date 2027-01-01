import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BooksByMonth, BooksByMonthSkeleton } from "@/components/pages/dashboard/BooksByMonth";
import { requireUser } from "@/server/auth/auth.guard";
import { getFinishedByMonth } from "@/server/stats/stats.service";
import type { FinishedBook, FinishedMonth } from "@/types/stats.type";
import { currentYear } from "@/server/goals/goal.rules";
import { expectAccessible } from "../../a11y";

const YEAR = currentYear(new Date());

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getFinishedByMonth: vi.fn() }));

const book = (readId: string, id: string, title: string): FinishedBook => ({ readId, id, title, coverUrl: null });
const year = (finished: Record<string, FinishedBook[]>): FinishedMonth[] =>
  Array.from({ length: 12 }, (_, index) => {
    const month = `2026-${String(index + 1).padStart(2, "0")}`;
    return { month, books: finished[month] ?? [] };
  });
const show = async (finished: Record<string, FinishedBook[]>) => {
  vi.mocked(getFinishedByMonth).mockResolvedValue(year(finished));
  render(await BooksByMonth({ year: YEAR, className: "col-span-6" }));
};
const width = (name: RegExp) => (screen.getByRole("button", { name }).firstElementChild as HTMLElement).style.width;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("BooksByMonth", () => {
  it("has a row for every month, and a bar with covers for those with books", async () => {
    await show({ "2026-01": [book("1", "d", "Dune")], "2026-12": [book("2", "e", "Emma"), book("3", "d", "Dune")] });
    expect(getFinishedByMonth).toHaveBeenCalledWith("user-1", YEAR);
    expect(screen.getByRole("region", { name: "Books finished by month" }).className).toContain("col-span-6");
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    expect(screen.getAllByRole("button").map((bar) => bar.getAttribute("aria-label"))).toEqual([
      "January: 1 book",
      "December: 2 books",
    ]);
    expect(screen.getByText("February: no books")).toBeTruthy();
    expect(screen.getByRole("button", { name: /December/ }).querySelectorAll("img")).toHaveLength(2);
    // Too small to read on a cover.
    expect(screen.queryByText("Emma")).toBeNull();
    await expectAccessible();
  });

  it("measures the bars against five books, or the fullest month past that", async () => {
    await show({ "2026-01": [book("1", "d", "Dune")] });
    expect(width(/January/)).toBe("20%");
    const many = Array.from({ length: 10 }, (_, index) => book(`m${index}`, `m${index}`, `Book ${index}`));
    await show({ "2026-03": [book("1", "d", "Dune")], "2026-04": many });
    expect([width(/March/), width(/April/)]).toEqual(["10%", "100%"]);
  });

  it("has the covers as far apart in every month, by the fullest one", async () => {
    const books = (count: number, of: string) => Array.from({ length: count }, (_, index) => book(`${of}${index}`, `${of}${index}`, `Book ${index}`));
    await show({ "2026-02": books(1, "a"), "2026-11": books(12, "b"), "2026-12": books(10, "c") });
    const steps = screen.getAllByRole("button").map((track) => (track.firstElementChild as HTMLElement).style.getPropertyValue("--step"));
    expect(steps).toHaveLength(3);
    expect(new Set(steps)).toEqual(new Set(["min(1rem, (100cqw - 1.625rem) / 11)"]));
    expect(width(/November/)).toBe("100%");
    expect(Number.parseFloat(width(/December/))).toBeCloseTo((10 / 12) * 100, 2);
  });

  it("opens a month's books, a reread twice, each linking to its page", async () => {
    await show({ "2026-12": [book("1", "d", "Dune"), book("2", "e", "Emma"), book("3", "d", "Dune")] });
    await userEvent.click(screen.getByRole("button", { name: "December: 3 books" }));
    const list = within(await screen.findByRole("dialog", { name: "December 2026 - 3 books" }));
    expect(list.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Dune", "/books/d"],
      ["Emma", "/books/e"],
      ["Dune", "/books/d"],
    ]);
  });

  it("has a skeleton in the same place", () => {
    render(<BooksByMonthSkeleton className='col-span-6' />);
    expect(screen.getByRole("region", { name: "Books finished by month" }).className).toContain("col-span-6");
  });
});
