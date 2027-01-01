import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { MosaicPage } from "@/components/pages/journal/mosaic/MosaicPage";
import { CELEBRATION_MS } from "@/lib/goal-celebration";
import type { NotebookPageState } from "@/types/journal.type";
import type { MosaicSquare } from "@/types/stats.type";
import { expectAccessible } from "../../../a11y";

const bands = { month: 2, days: 11, pages: 8, genre: 9 };
const square = (index: number, more: Partial<MosaicSquare> = {}): MosaicSquare => ({
  id: `read-${index}`,
  bands,
  book: { id: `book-${index}`, title: `Book ${index}` },
  days: 15,
  pages: 512,
  genre: "Poetry",
  ...more,
});
const squares = (count: number) => Array.from({ length: count }, (_, index) => square(index));
const fills = (drawn: Element) => [...drawn.querySelectorAll("path")].map((path) => path.style.fill);
const button = (index: number) => screen.getByRole("button", { name: new RegExp(`^Book ${index}\\.`) });

it.each([0, 1, 62, 140])("is a full page of squares with %i books, that many colored", async (count) => {
  const { container } = render(<MosaicPage year={2026} squares={squares(count)} finished={count} goal={null} />);
  const mosaic = screen.getByLabelText(`Mosaic of 2026: ${count} ${count === 1 ? "book" : "books"} finished`);
  expect(container.querySelectorAll("[data-filled]")).toHaveLength(count);
  expect(within(mosaic).queryAllByRole("button")).toHaveLength(count);
  expect(within(mosaic).queryAllByText("Not read yet")).toHaveLength(140 - count);
  const rows = mosaic.querySelectorAll("tr");
  expect([rows.length, rows[0].children.length]).toEqual([14, 10]);
  await expectAccessible();
});

it("colors the triangles by the key, with one for what isn't known", () => {
  const { container } = render(<MosaicPage year={2026} squares={[square(0), square(1, { bands: { ...bands, days: null } })]} finished={2} goal={null} />);
  const [first, second, ...others] = container.querySelectorAll("[data-filled]");
  expect(fills(first)).toEqual(["var(--mosaic-month-3)", "var(--mosaic-days-12)", "var(--mosaic-pages-9)", "var(--mosaic-genre-10)"]);
  expect(fills(second)[1]).toBe("var(--mosaic-unknown)");
  expect(others).toEqual([]);
});

it("says which book a square is, and its details", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} goal={null} />);
  expect(button(1).getAttribute("aria-label")).toBe("Book 1. Month finished: March, Days it took: 15 days, Pages: 512, Genre: Poetry");
  fireEvent.click(button(1));
  const info = within(await screen.findByRole("dialog", { name: "Book 1" }));
  expect(info.getByRole("link", { name: "Book 1" }).getAttribute("href")).toBe("/books/book-1");
  expect(info.getAllByRole("definition").map(({ textContent }) => textContent)).toEqual(["March", "15 days", "512", "Poetry"]);
  await expectAccessible();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  await expect.poll(() => screen.queryByRole("dialog")).toBeNull();
});

const hover = (index: number) => {
  fireEvent.pointerEnter(button(index), { pointerType: "mouse" });
  fireEvent.mouseEnter(button(index));
  fireEvent.mouseMove(button(index));
};

it("opens on hover, and lets the mouse through to the squares under it", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} goal={null} />);
  hover(2);
  const info = await screen.findByRole("dialog", { name: "Book 2" });
  expect(info.className).toContain("pointer-events-none");
  expect(info.parentElement?.className).toContain("pointer-events-none");
});

it("stays on a clicked square while others are hovered", async () => {
  render(<MosaicPage year={2026} squares={squares(3)} finished={3} goal={null} />);
  fireEvent.click(button(1));
  const info = await screen.findByRole("dialog", { name: "Book 1" });
  expect(info.className).not.toContain("pointer-events-none");
  hover(2);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(screen.queryByRole("dialog", { name: "Book 2" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "Book 1" })).toBeTruthy();
});

it("says what isn't known", () => {
  const unknown = { bands: { month: null, days: null, pages: null, genre: null }, days: null, pages: null, genre: null };
  render(<MosaicPage year={2026} squares={[square(0, unknown)]} finished={1} goal={null} />);
  expect(button(0).getAttribute("aria-label")).toBe("Book 0. Month finished: Not known, Days it took: Not known, Pages: Not known, Genre: Not known");
});

it("is one stop for the keyboard, moved with the arrows", () => {
  render(<MosaicPage year={2026} squares={squares(24)} finished={24} goal={null} />);
  const stops = () => screen.getAllByRole("button").filter(({ tabIndex }) => tabIndex === 0);
  expect(stops()).toEqual([button(0)]);
  button(0).focus();
  const press = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });
  for (const [key, place] of [["ArrowLeft", 0], ["ArrowUp", 0], ["End", 9], ["ArrowRight", 10], ["ArrowLeft", 9], ["ArrowDown", 19], ["ArrowDown", 19], ["Home", 10], ["ArrowDown", 20], ["End", 23], ["ArrowRight", 23], ["ArrowUp", 13]] as const) {
    press(key);
    expect(document.activeElement).toBe(button(place));
    expect(stops()).toEqual([button(place)]);
  }
});

describe("the year's goal of books", () => {
  const page = (count: number, goal: number | null, before = 0) => <MosaicPage year={2026} squares={squares(count)} before={before} finished={before + count} goal={goal} />;
  const starred = () => document.querySelector("[data-goal]")?.getAttribute("transform");

  it("has a banner only until the next book, and marks the book that reached it from then on", async () => {
    const { rerender } = render(page(9, 10));
    expect(starred()).toBeUndefined();
    rerender(page(10, 10));
    expect(screen.getByText("Goal reached: 10 books")).toBeTruthy();
    expect(starred()).toBe("translate(900 0)");
    await expectAccessible();
    rerender(page(11, 10));
    expect(screen.queryByText(/^Goal reached/)).toBeNull();
    const strong = [...document.querySelectorAll("[data-filled]")].filter((one) => fills(one).some((fill) => fill.startsWith("oklch(from var(--mosaic-")));
    expect(strong).toEqual([document.querySelector("[data-goal]")]);
    expect(starred()).toBe("translate(900 0)");
    expect(button(9).getAttribute("aria-label")).toMatch(/Genre: Poetry\. Reached the goal of 10 books$/);
    expect(button(8).getAttribute("aria-label")).not.toContain("goal");
    fireEvent.click(button(9));
    expect(within(await screen.findByRole("dialog", { name: "Book 9" })).getByText("Reached the goal of 10 books")).toBeTruthy();
  });

  it("marks it only on its own page", () => {
    const { rerender } = render(page(140, 142));
    expect(starred()).toBeUndefined();
    rerender(page(12, 142, 140));
    expect(starred()).toBe("translate(100 0)");
  });
});

describe("opening the page", () => {
  const page = (count: number, goal: number | null, state: NotebookPageState = "shown") => (
    <PageStateProvider state={state}>
      <MosaicPage year={2026} squares={squares(count)} finished={count} goal={goal} />
    </PageStateProvider>
  );
  const phase = () => document.querySelector("[data-celebration]")?.getAttribute("data-celebration");
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom draws nothing.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("pops the squares up line by line, from left to right, once the goal is reached", () => {
    render(page(20, 20));
    expect(phase()).toBe("playing");
    const delays = [...document.querySelectorAll<SVGElement>("[data-filled] > g")].map(({ style }) => Number.parseFloat(style.animationDelay));
    expect(delays).toHaveLength(20);
    expect(delays[0]).toBe(0);
    expect(delays.slice(1).every((delay, index) => delay > delays[index])).toBe(true);
    wait(CELEBRATION_MS);
    expect(phase()).toBe("done");
  });

  it.each([["one book short of the goal", 29, 30], ["past the goal", 31, 30], ["with no goal", 30, null]])("is still %s", (_, count, goal) => {
    render(page(count, goal));
    expect(phase()).toBe("done");
    expect(document.querySelector("canvas")).toBeNull();
  });

  it.each([["the goal is reached", 21, 21], ["the page is full", 140, null]])("ends in a celebration that goes away when %s", (_, count, goal) => {
    render(page(count, goal));
    expect(document.querySelector("canvas")?.getAttribute("aria-hidden")).toBe("true");
    wait(CELEBRATION_MS);
    expect(document.querySelector("canvas")).toBeNull();
  });

  it("waits for the page to land, and plays again when it's opened again", () => {
    const { rerender } = render(page(21, 21, "turning"));
    wait(5000);
    expect(phase()).toBe("waiting");
    rerender(page(21, 21));
    expect(phase()).toBe("playing");
    wait(CELEBRATION_MS);
    rerender(page(21, 21, "sizer"));
    rerender(page(21, 21));
    expect(phase()).toBe("playing");
  });

  it("stands still with reduced motion, or with no books", () => {
    render(page(0, 21));
    expect(phase()).toBe("done");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(page(140, 21));
    expect([...document.querySelectorAll("[data-celebration]")].map((one) => one.getAttribute("data-celebration"))).toEqual(["done", "done"]);
    expect(document.querySelector("canvas")).toBeNull();
  });
});
