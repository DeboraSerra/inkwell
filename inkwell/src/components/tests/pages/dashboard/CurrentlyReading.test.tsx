import { CurrentlyReading, ReadingNowSkeleton } from "@/components/pages/dashboard/CurrentlyReading";
import { requireUser } from "@/server/auth/auth.guard";
import { getFirstLogYear, getReadingStreak, listCurrentlyReading } from "@/server/stats/stats.service";
import type { ReadingNowBook, ReadingStreak } from "@/types/stats.type";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({
  getFirstLogYear: vi.fn(),
  getReadingStreak: vi.fn(),
  listCurrentlyReading: vi.fn(),
}));

// Tested on its own.
vi.mock("@/components/pages/dashboard/CurrentlyReading/ReadingTracker", () => ({
  ReadingTracker: ({ books, streak, firstYear }: { books: ReadingNowBook[]; streak: ReadingStreak; firstYear: number }) => (
    <p data-first-year={firstYear}>Streak of {streak.length}, tracking {books.map(({ title }) => title).join(", ")}</p>
  ),
}));

const book = (
  id: string,
  fields: Partial<ReadingNowBook> = {},
): ReadingNowBook => ({
  id,
  title: `Title ${id}`,
  authors: [],
  coverUrl: null,
  formats: [],
  pageCount: null,
  audioMinutes: null,
  trackBy: null,
  progress: null,
  lastReadOn: null,
  ...fields,
});

// A Server Component: awaited, then rendered.
const show = async () => render(await CurrentlyReading({ className: "col-span-7" }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getReadingStreak).mockResolvedValue({ lastDay: "2026-12-26", length: 3, days: [] });
  vi.mocked(getFirstLogYear).mockResolvedValue(2024);
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("CurrentlyReading", () => {
  it("gives the reader's books to the tracker, with a link to the shelf", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({
      books: [book("a"), book("b")],
      total: 2,
    });
    await show();
    expect(listCurrentlyReading).toHaveBeenCalledWith("user-1");
    expect(getReadingStreak).toHaveBeenCalledWith("user-1");
    expect(getFirstLogYear).toHaveBeenCalledWith("user-1", expect.any(Date));
    expect(document.querySelector("[data-first-year='2024']")).toBeTruthy();
    expect(
      within(
        screen.getByRole("region", { name: "Currently reading" }),
      ).getByText("Streak of 3, tracking Title a, Title b"),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "See all" }).getAttribute("href"),
    ).toBe("/books/shelves?shelf=reading");
    await expectAccessible();
  });

  it("says how many there are when not all fit", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({
      books: [book("a")],
      total: 9,
    });
    await show();
    expect(screen.getByRole("link", { name: "See all 9" })).toBeTruthy();
  });

  it("keeps the streak with nothing being read", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({ books: [], total: 0 });
    await show();
    expect(screen.queryByRole("link", { name: /See all/ })).toBeNull();
    expect(screen.getByText("Streak of 3, tracking")).toBeTruthy();
  });
});

describe("ReadingNowSkeleton", () => {
  it("is the same named section, marked as loading", async () => {
    render(<ReadingNowSkeleton className='col-span-7' />);
    const section = screen.getByRole("region", { name: "Currently reading" });
    expect(section.querySelector("[aria-busy=true]")).toBeTruthy();
    await expectAccessible();
  });
});
