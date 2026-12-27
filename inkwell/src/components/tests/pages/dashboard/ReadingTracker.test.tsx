import { localToday } from "@/components/common/date-input";
import { ReadingTracker } from "@/components/pages/dashboard/CurrentlyReading/ReadingTracker";
import type { ReadingNowBook, ReadingStreak } from "@/types/stats.type";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../a11y";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/pages/context", () => ({
  useBooksContext: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/server/library/library.controller", () => ({ changeBookStatus: vi.fn() }));
vi.mock("@/server/journal/journal.controller", () => ({
  loadLogBooks: vi.fn(),
  markReadToday: vi.fn(),
  saveLogDay: vi.fn(),
  trackProgress: vi.fn(),
}));

// Embla needs a real layout, so this carousel only keeps which slide is active.
const carousel = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  let index = 0;
  const api = {
    selectedScrollSnap: () => index,
    containerNode: () => document.querySelector("section"),
    slideNodes: () => [...document.querySelectorAll("[data-slide]")],
    scrollTo: (next: number) => {
      index = next;
      for (const listener of listeners) listener();
    },
    on: (_event: string, listener: () => void) => {
      listeners.add(listener);
      return api;
    },
    off: (_event: string, listener: () => void) => {
      listeners.delete(listener);
      return api;
    },
  };
  return api;
});
vi.mock("@/components/ui/carousel", async () => {
  const { useEffect } = await import("react");
  const Box = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return {
    Carousel: ({ children, setApi }: { children: ReactNode; setApi: (api: unknown) => void }) => {
      useEffect(() => setApi(carousel), [setApi]);
      return <section aria-label='Books'>{children}</section>;
    },
    CarouselContent: Box,
    CarouselItem: ({ children }: { children: ReactNode }) => <div data-slide>{children}</div>,
  };
});

const book = (
  id: string,
  title: string,
  fields: Partial<ReadingNowBook> = {},
): ReadingNowBook => ({
  id,
  title,
  authors: [],
  coverUrl: null,
  formats: [],
  pageCount: 320,
  audioMinutes: null,
  trackBy: null,
  progress: null,
  lastReadOn: localToday(),
  ...fields,
});
const hobbit = book("ub-1", "The Hobbit", {
  authors: ["J.R.R. Tolkien"],
  coverUrl: "https://example.com/hobbit.jpg",
  formats: ["EBOOK", "AUDIO"],
  progress: 30.9,
});
const dune = book("ub-2", "Dune", { formats: ["PHYSICAL"], progress: 50 });
const cover = (name: RegExp) => screen.getByRole("button", { name });
const page = () =>
  screen.getByLabelText<HTMLInputElement>("Page you're on").value;

const streak: ReadingStreak = { lastDay: localToday(), length: 12, days: [localToday()] };
const slideTo = (index: number) => act(() => carousel.scrollTo(index));

beforeEach(() => carousel.scrollTo(0));

describe("ReadingTracker", () => {
  it("shows the streak and each book's cover, with its progress and formats", async () => {
    render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    expect(screen.getByText("12 day streak")).toBeTruthy();
    expect(screen.getByText("Read on 1 of the last 7 days")).toBeTruthy();
    expect(cover(/Hobbit/).textContent).toBe("31% read, The Hobbit by J.R.R. Tolkien");
    expect(cover(/Hobbit/).getAttribute("aria-current")).toBe("true");
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("false");
    const formats = within(screen.getByRole("list", { name: "Formats of The Hobbit" })).getAllByRole("listitem");
    expect(formats.map((item) => item.textContent)).toEqual(["Ebook", "Audiobook"]);
    await expectAccessible();
  });

  it("tracks the active book, closing the form when another one is", async () => {
    render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    await userEvent.click(screen.getByRole("button", { name: "Track progress" }));
    expect(page()).toBe("99");
    slideTo(1);
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("true");
    expect(screen.queryByRole("form")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Track progress" }));
    expect(page()).toBe("160");
  });

  const titles = () =>
    [...document.querySelectorAll("[data-slide]")].flatMap((slide) => slide.textContent?.match(/Hobbit|Dune|Emma/) ?? []);

  it("keeps the books in place when one is marked as read, until the next visit", () => {
    const undated = { ...dune, lastReadOn: null };
    const { rerender, unmount } = render(<ReadingTracker books={[hobbit, undated]} streak={streak} firstYear={2026} />);
    slideTo(1);
    // Started today, so the server now puts it first.
    rerender(<ReadingTracker books={[dune, hobbit]} streak={streak} firstYear={2026} />);
    expect(titles()).toEqual(["Hobbit", "Dune"]);
    expect(carousel.selectedScrollSnap()).toBe(1);
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: "Track progress" })).toBeTruthy();
    unmount();
    render(<ReadingTracker books={[dune, hobbit]} streak={streak} firstYear={2026} />);
    expect(titles()).toEqual(["Dune", "Hobbit"]);
  });

  it("stays on the active book when another is added before it", () => {
    const { rerender } = render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    slideTo(1);
    rerender(<ReadingTracker books={[book("ub-3", "Emma"), hobbit, dune]} streak={streak} firstYear={2026} />);
    expect(titles()).toEqual(["Emma", "Hobbit", "Dune"]);
    expect(carousel.selectedScrollSnap()).toBe(2);
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("true");
  });

  it("moves on to the next book when the active one leaves", () => {
    const { rerender } = render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    rerender(<ReadingTracker books={[dune]} streak={streak} firstYear={2026} />);
    expect(titles()).toEqual(["Dune"]);
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("true");
  });

  it("asks about today first, for each book on its own", () => {
    render(<ReadingTracker books={[hobbit, { ...dune, lastReadOn: null }]} streak={streak} firstYear={2026} />);
    expect(screen.queryByRole("button", { name: "I read today" })).toBeNull();
    slideTo(1);
    expect(screen.getByRole("button", { name: "I read today" })).toBeTruthy();
  });

  it("stops Tab at the active book alone, with the focus following it", async () => {
    render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    const track = screen.getByRole("button", { name: "Track progress" });
    track.focus();
    // Past the streak's options.
    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement).toBe(cover(/Hobbit/));
    slideTo(1);
    expect(document.activeElement).toBe(cover(/Dune/));
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(track);
    expect(cover(/Dune/).getAttribute("aria-current")).toBe("true");
  });

  it("picks a clicked book, and opens its menu", async () => {
    render(<ReadingTracker books={[hobbit, dune]} streak={streak} firstYear={2026} />);
    await userEvent.click(cover(/Dune/));
    expect(carousel.selectedScrollSnap()).toBe(1);
    expect((await screen.findByRole("menuitem", { name: "Open book details" })).getAttribute("href")).toBe("/books/ub-2");
    expect(screen.getByRole("menuitem", { name: "Open reading list" }).getAttribute("href")).toBe("/books/shelves?shelf=reading");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("ends with adding a book, which has nothing to track", () => {
    render(<ReadingTracker books={[hobbit]} streak={streak} firstYear={2026} />);
    slideTo(1);
    expect(screen.getByRole("button", { name: "Add a book from your TBR" }).tabIndex).toBe(0);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "I read today" }).disabled).toBe(true);
  });

  it("keeps the streak and adding a book with nothing being read", async () => {
    render(<ReadingTracker books={[]} streak={{ lastDay: null, length: 0, days: [] }} firstYear={2026} />);
    expect(screen.getByText("0 day streak")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "I read today" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Add a book from your TBR" })).toBeTruthy();
    await expectAccessible();
  });
});
