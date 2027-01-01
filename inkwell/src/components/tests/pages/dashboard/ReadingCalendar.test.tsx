import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadingCalendar, ReadingCalendarSkeleton } from "@/components/pages/dashboard/ReadingCalendar";
import { MonthCalendar } from "@/components/pages/dashboard/ReadingCalendar/MonthCalendar";
import { useToday } from "@/hooks/useToday";
import { requireUser } from "@/server/auth/auth.guard";
import { loadReadingMonth } from "@/server/stats/stats.controller";
import { getBestStreak, getReadingMonth } from "@/server/stats/stats.service";
import { currentYear } from "@/server/goals/goal.rules";
import type { CalendarBook, ReadingMonth } from "@/types/stats.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getBestStreak: vi.fn(), getReadingMonth: vi.fn() }));
vi.mock("@/server/stats/stats.controller", () => ({ loadReadingMonth: vi.fn() }));
vi.mock("@/hooks/useToday", () => ({ useToday: vi.fn() }));

const book = (id: string, title: string, finished = false): CalendarBook => ({ id, title, coverUrl: `https://x/${id}`, finished });
const december: ReadingMonth = {
  month: "2026-12",
  days: [
    { day: "2026-12-05", books: [book("e", "Emma")] },
    { day: "2026-12-16", books: [book("d", "Dune", true), book("h", "The Hobbit"), book("e", "Emma")] },
  ],
};
const november: ReadingMonth = { month: "2026-11", days: [{ day: "2026-11-12", books: [book("d", "Dune")] }] };

const previous = () => screen.getByRole("button", { name: "Previous month" });
const next = () => screen.getByRole("button", { name: "Next month" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useToday).mockReturnValue("2026-12-26");
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getReadingMonth).mockResolvedValue(december);
  vi.mocked(getBestStreak).mockResolvedValue(12);
  vi.mocked(loadReadingMonth).mockResolvedValue({ reading: november });
});

describe("ReadingCalendar", () => {
  it("shows this month, with the books on each day", async () => {
    render(await ReadingCalendar({ year: currentYear(new Date()), className: "col-span-6" }));
    expect(getReadingMonth).toHaveBeenCalledWith("user-1", expect.objectContaining({ month: expect.any(String) }));
    expect(screen.getByRole("region", { name: "Reading calendar" }).className).toContain("col-span-6");
    const month = within(screen.getByRole("table", { name: "December 2026" }));
    expect(month.getAllByRole("button").map((day) => day.querySelector(".sr-only")?.textContent)).toEqual([
      "Saturday, December 5: 1 book",
      "Wednesday, December 16: 3 books, 1 finished",
    ]);
    expect(document.querySelector("[aria-current=date]")?.textContent).toBe("26");
    expect(loadReadingMonth).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("has the shown year's best streak beside the title, and nothing in a year with none", async () => {
    const { unmount } = render(await ReadingCalendar({ year: 2025 }));
    expect(getBestStreak).toHaveBeenCalledWith("user-1", 2025);
    expect(screen.getByText("Best streak:").parentElement?.textContent).toBe("Best streak: 12 days");
    unmount();
    vi.mocked(getBestStreak).mockResolvedValue(1);
    const one = render(await ReadingCalendar({ year: 2025 }));
    expect(screen.getByText("Best streak:").parentElement?.textContent).toBe("Best streak: 1 day");
    one.unmount();
    vi.mocked(getBestStreak).mockResolvedValue(0);
    render(await ReadingCalendar({ year: 2025 }));
    expect(screen.queryByText("Best streak:")).toBeNull();
  });

  it("piles up to three covers, the first book's in front, and counts the rest", () => {
    const covers = () => [...screen.getByRole("button", { name: /December 16/ }).querySelectorAll("img")].map((img) => img.getAttribute("src"));
    const { rerender } = render(<MonthCalendar current={december} />);
    // The last one drawn is in front.
    expect(covers()).toEqual(["https://x/e", "https://x/h", "https://x/d"]);
    expect(screen.queryByText(/^\+/)).toBeNull();
    const books = [...december.days[1].books, book("p", "Persuasion"), book("u", "Ulysses")];
    rerender(<MonthCalendar current={{ month: "2026-12", days: [{ day: "2026-12-16", books }] }} />);
    expect(covers()).toHaveLength(3);
    expect(screen.getByText("+2")).toBeTruthy();
  });

  it("positions real covers and placeholders alike, so the first book's stays in front", () => {
    const books = [book("d", "Dune"), { ...book("n", "No cover"), coverUrl: null }];
    render(<MonthCalendar current={{ month: "2026-12", days: [{ day: "2026-12-16", books }] }} />);
    const pile = [...(screen.getByRole("button", { name: /December 16/ }).lastElementChild?.children ?? [])];
    expect(pile).toHaveLength(2);
    expect(pile.at(-1)?.getAttribute("src")).toBe("https://x/d");
    for (const cover of pile) expect(cover.classList.contains("relative")).toBe(true);
  });

  it("fills in the days read in gold, and the month's others in a muted color", () => {
    render(<MonthCalendar current={december} />);
    expect(screen.getByRole("button", { name: /December 16/ }).className).toContain("bg-anzac-400");
    const unread = screen.getByText("17").parentElement;
    expect(unread?.className).toMatch(/\bborder\b/);
    expect(unread?.className).toContain("bg-muted");
  });

  it("only outlines the days around the month, unread by screen readers, whatever was read on them", async () => {
    const days = [...december.days, { day: "2026-11-30", books: [book("p", "Persuasion")] }];
    render(<MonthCalendar current={{ month: "2026-12", days }} />);
    const cells = screen.getAllByRole("cell");
    const around = [...cells.slice(0, 2), ...cells.slice(-2)].map((cell) => cell.firstElementChild);
    expect(around.map((tile) => tile?.textContent)).toEqual(["29", "30", "1", "2"]);
    for (const tile of around) {
      expect(tile?.className).toMatch(/\bborder\b/);
      expect(tile?.className).not.toContain("bg-");
      expect(tile?.getAttribute("aria-hidden")).toBe("true");
    }
    expect(screen.getAllByRole("button", { name: /book/ })).toHaveLength(2);
    await expectAccessible();
  });

  it("marks today only in its own month", async () => {
    vi.mocked(useToday).mockReturnValue("2026-12-01");
    render(<MonthCalendar current={december} />);
    expect(document.querySelector("[aria-current=date] > div")?.className).toContain("ring-1");
    // November's last week has 1 December too.
    await userEvent.click(previous());
    expect(document.querySelector("[aria-current=date]")).toBeNull();
    expect(document.querySelector("td .ring-1.ring-foreground")).toBeNull();
  });

  it("opens a day's books, each linking to its page", async () => {
    render(<MonthCalendar current={december} />);
    await userEvent.click(screen.getByRole("button", { name: /December 16/ }));
    const day = within(await screen.findByRole("dialog", { name: "Wednesday, December 16" }));
    expect(day.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Dune Finished", "/books/d"],
      ["The Hobbit", "/books/h"],
      ["Emma", "/books/e"],
    ]);
  });

  it("loads other months, up to this one", async () => {
    render(<MonthCalendar current={december} />);
    expect(next().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(previous());
    expect(loadReadingMonth).toHaveBeenCalledWith("2026-11");
    expect(await screen.findByRole("button", { name: "Thursday, November 12: 1 book" })).toBeTruthy();
    await userEvent.click(next());
    expect(screen.getByRole("table", { name: "December 2026" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /December 5/ })).toBeTruthy();
    // Now disabled, but it keeps the focus.
    expect(document.activeElement).toBe(next());
    expect(loadReadingMonth).toHaveBeenCalledTimes(1);
  });

  it("ignores a month that arrives after moving on", async () => {
    let arrive: (result: { reading: ReadingMonth }) => void = () => undefined;
    vi.mocked(loadReadingMonth).mockReturnValueOnce(new Promise((resolve) => { arrive = resolve; }));
    render(<MonthCalendar current={december} />);
    await userEvent.click(previous());
    expect(screen.getByRole("table", { name: "November 2026" }).getAttribute("aria-busy")).toBe("true");
    vi.mocked(loadReadingMonth).mockResolvedValue({ reading: { month: "2026-10", days: [] } });
    await userEvent.click(previous());
    arrive({ reading: november });
    await waitFor(() => expect(screen.getByRole("table", { name: "October 2026" }).getAttribute("aria-busy")).toBe("false"));
  });

  it("says so when a month doesn't load, until another does", async () => {
    vi.mocked(loadReadingMonth).mockRejectedValue(new Error("offline"));
    render(<MonthCalendar current={december} />);
    await userEvent.click(previous());
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be loaded");
    await userEvent.click(next());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("loads the month showing again when the page refreshes", async () => {
    const { rerender } = render(<MonthCalendar current={december} />);
    await userEvent.click(previous());
    await screen.findByRole("button", { name: /November 12/ });
    rerender(<MonthCalendar current={{ ...december }} />);
    await waitFor(() => expect(loadReadingMonth).toHaveBeenCalledTimes(2));
  });

  it("loads the reader's month when the server is already in the next", async () => {
    vi.mocked(useToday).mockReturnValue("2026-11-30");
    render(<MonthCalendar current={december} />);
    expect(await screen.findByRole("button", { name: /November 12/ })).toBeTruthy();
    expect(next().getAttribute("aria-disabled")).toBe("true");
  });

  it("opens a past year on its last month, with the arrows still working", async () => {
    const last = `${currentYear(new Date()) - 1}-12`;
    vi.mocked(useToday).mockReturnValue(`${currentYear(new Date())}-06-15`);
    vi.mocked(getReadingMonth).mockResolvedValue({ month: last, days: [] });
    render(await ReadingCalendar({ year: currentYear(new Date()) - 1 }));
    expect(getReadingMonth).toHaveBeenCalledWith("user-1", expect.objectContaining({ month: last }));
    expect(screen.getByRole("table", { name: `December ${currentYear(new Date()) - 1}` })).toBeTruthy();
    expect(loadReadingMonth).not.toHaveBeenCalled();
    expect(next().getAttribute("aria-disabled")).not.toBe("true");
  });

  it("goes back from the next year's first month, and returns to it", async () => {
    render(<MonthCalendar current={{ month: "2027-01", days: [] }} followsToday={false} />);
    expect(next().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(previous());
    expect(screen.getByRole("table", { name: "December 2026" })).toBeTruthy();
    await userEvent.click(next());
    expect(screen.getByRole("table", { name: "January 2027" })).toBeTruthy();
  });

  it("has a skeleton in the same place", () => {
    render(<ReadingCalendarSkeleton className='col-span-6' />);
    expect(screen.getByRole("region", { name: "Reading calendar" }).className).toContain("col-span-6");
  });
});
