import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotebookProvider } from "@/components/contexts/NotebookContext";
import { Journal } from "@/components/pages/journal";
import { journalPages } from "@/lib/journal-pages";
import { expectAccessible } from "../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({
  default: ({ href, onClick, scroll: _, ...props }: ComponentProps<"a"> & { scroll?: boolean }) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        if (!event.metaKey) push(href);
      }}
    />
  ),
}));
vi.mock("@/server/reviews/reviews.controller", () => ({ saveRatings: vi.fn() }));
vi.mock("@/server/notebook/notebook.controller", () => ({ saveCover: vi.fn() }));

const pages = journalPages(2026, [{ slug: "list", title: "List", isBuilt: true }], { list: 8 });
const PAGE = 400;
const pathOf = (index: number) => pages[index].path;
// The cover, the contents, then the list's pages from 2.
const page = (index: number) => {
  const path = pathOf(index);
  return (
    <NotebookProvider>
      {/* A new copy each time, as the server sends. */}
      <Journal key={path} year={2026} current={2026} pages={structuredClone(pages)} path={path} coverMessage="Dragons" />
    </NotebookProvider>
  );
};

let rerender: ReturnType<typeof render>["rerender"];
const openAt = (index: number) => {
  ({ rerender } = render(page(index)));
};
// The page the server answers with.
const arrive = (index: number) => rerender(page(index));
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const leaf = () => document.querySelector("[data-strip]");
const press = (name: string, init = {}) => fireEvent.click(screen.getAllByRole("button", { name })[0], init);
const corner = (side: string) => document.querySelector(`[data-corner=${side}]`) as HTMLElement;

const pointer = (type: string, target: Element | Window, x: number, init: Partial<PointerEventInit> = {}) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, button: 0, buttons: type === "pointerup" ? 0 : 1, ...init });
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId ?? 1 },
    isPrimary: { value: init.isPrimary ?? true },
    pointerType: { value: init.pointerType ?? "mouse" },
    timeStamp: { value: performance.now() },
  });
  act(() => {
    target.dispatchEvent(event);
  });
};
// Takes a corner and moves it, slowly unless told otherwise.
const pull = (side: string, from: number, places: number[], ms = 300) => {
  pointer("pointerdown", corner(side), from);
  for (const x of places) {
    pass(ms);
    pointer("pointermove", globalThis as unknown as Window, x);
  }
};
const release = (x: number, type = "pointerup") => pointer(type, globalThis as unknown as Window, x);

const setWide = (isWide: boolean) => {
  document.querySelector("#width")?.remove();
  const style = document.createElement("style");
  style.id = "width";
  style.textContent = isWide
    ? String.raw`.\@4xl\:hidden { display: none } .\@4xl\:grid-cols-2 { grid-template-columns: 1px 1px }`
    : ".hidden { display: none }";
  document.head.append(style);
};

beforeEach(() => {
  vi.useFakeTimers();
  push.mockClear();
  setWide(false);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  HTMLElement.prototype.setPointerCapture = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(PAGE);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, PAGE, 600));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the links under the notebook", () => {
  const texts = () => screen.getAllByRole("button", { name: /^(Previous|Next): / }).map(({ textContent }) => textContent);

  it("say only the number of another page of the same section", () => {
    openAt(4);
    expect(texts()).toEqual(expect.arrayContaining(["Page 2", "Page 4"]));
    expect(screen.getAllByRole("button", { name: "Next: List, page 4" })).not.toHaveLength(0);
  });

  it("don't call the first page by the title of the one that's open", () => {
    openAt(3);
    expect(texts()).toEqual(expect.arrayContaining(["Page 1", "Page 3"]));
    expect(screen.getAllByRole("button", { name: "Previous: List, page 1" })).not.toHaveLength(0);
  });

  it("name the section that comes before or after", () => {
    openAt(1);
    expect(texts()).toEqual(expect.arrayContaining(["Cover", "List"]));
  });
});

describe("closing the notebook", () => {
  const cover = () => screen.getByRole("heading", { level: 1, name: "Dragons" });

  it.each([
    ["the contents", 1, false],
    ["a page in the middle", 5, false],
    ["the last page", 9, false],
    ["the contents", 1, true],
    ["a page in the middle", 5, true],
    ["the last page", 9, true],
  ])("shuts the cover in one turn from %s (%i, wide: %s)", (_name, index, isWide) => {
    setWide(isWide);
    openAt(index);
    press("Close notebook");
    expect(push).toHaveBeenCalledExactlyOnceWith(pathOf(0));
    // One stiff board, over whatever was open.
    expect(document.querySelectorAll("[data-strip]")).toHaveLength(1);
    arrive(0);
    pass(1000);
    expect(leaf()).toBeNull();
    expect(document.activeElement).toBe(cover());
    expect(screen.getByRole("button", { name: "Close notebook" }).className).toContain("invisible");
  });

  it("opens again where it was on going back", () => {
    openAt(5);
    press("Close notebook");
    arrive(0);
    pass(1000);
    arrive(5);
    expect(document.querySelectorAll("[data-strip]")).toHaveLength(1);
    pass(1000);
    expect(title()).toBe("List, page 4");
    expect(leaf()).toBeNull();
  });

  it("lands a page still turning, and closes from there", () => {
    openAt(3);
    press("Next: List, page 3");
    pass(100);
    press("Close notebook");
    arrive(4);
    arrive(0);
    pass(1000);
    expect(document.activeElement).toBe(cover());
    expect(leaf()).toBeNull();
  });

  it("closes without turning when motion is reduced", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    openAt(5);
    press("Close notebook");
    expect(leaf()).toBeNull();
    expect(document.activeElement).toBe(cover());
  });

  it("stays open when the cover opens in a new tab", async () => {
    openAt(5);
    const close = screen.getByRole("button", { name: "Close notebook" });
    expect(close.getAttribute("href")).toBe(pathOf(0));
    fireEvent.click(close, { metaKey: true });
    expect(title()).toBe("List, page 4");
    vi.useRealTimers();
    await expectAccessible();
  });
});

it.each([0, 1, 5])("has the button to save images above the notebook, on page %i", (index) => {
  openAt(index);
  const save = screen.getByRole("button", { name: "Save pages as images" });
  expect(save.nextElementSibling?.getAttribute("aria-label")).toBe("Close notebook");
});

describe("turning a page with a link", () => {
  it("starts at once, then gives the focus to the new page's title", () => {
    openAt(3);
    press("Next: List, page 3");
    expect(push).toHaveBeenCalledWith(pathOf(4));
    expect(leaf()).toBeTruthy();
    expect(title()).toBe("List, page 3");
    pass(300);
    arrive(4);
    expect(leaf()).toBeTruthy();
    pass(900);
    expect(leaf()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "List, page 3" }));
  });

  it("doesn't read twice, or let the focus into, what is turning", async () => {
    openAt(3);
    press("Next: List, page 3");
    pass(200);
    expect(screen.getAllByRole("region").map((region) => region.querySelector("h1, h2")?.textContent)).toEqual(["List, page 3"]);
    for (const side of document.querySelectorAll("[data-side], [data-strip]")) expect(side.closest("[inert]")).toBeTruthy();
    vi.useRealTimers();
    await expectAccessible();
  });

  it("lands a page that is still turning when the next one starts", () => {
    openAt(3);
    press("Next: List, page 3");
    arrive(4);
    pass(100);
    press("Next: List, page 4");
    expect(title()).toBe("List, page 4");
    expect(document.querySelectorAll("[data-side=front]")).toHaveLength(1);
    // The page before, refreshed meanwhile, is no reason to go back.
    arrive(4);
    pass(1000);
    expect(title()).toBe("List, page 4");
    expect(leaf()).toBeNull();
  });

  it("keeps the last page asked for when answers come late", () => {
    openAt(3);
    press("Next: List, page 3");
    press("Next: List, page 4");
    arrive(4);
    pass(1000);
    expect(title()).toBe("List, page 4");
    arrive(5);
    pass(1000);
    expect(title()).toBe("List, page 4");
    expect(leaf()).toBeNull();
  });

  it("keeps the contents in place, out of sight, to stay as tall on every page", () => {
    openAt(9);
    const list = [...document.querySelectorAll("h2")].find((heading) => heading.textContent === "Contents");
    expect(list?.closest("[inert]")?.className).toContain("invisible");
    expect(screen.queryByRole("heading", { name: "Contents" })).toBeNull();
  });

  it("waits for a page that isn't loaded, then turns once however far", () => {
    openAt(1);
    arrive(9);
    expect(title()).toBe("List, page 8");
    expect(leaf()).toBeTruthy();
    pass(1000);
    expect(leaf()).toBeNull();
    arrive(1);
    expect(leaf()).toBeTruthy();
    pass(1000);
    expect(leaf()).toBeNull();
    expect(title()).toBe("Contents");
    expect(push).not.toHaveBeenCalled();
  });

  it("goes back to a page it turned from before", () => {
    openAt(3);
    press("Next: List, page 3");
    arrive(4);
    pass(1000);
    arrive(3);
    pass(1000);
    arrive(4);
    expect(title()).toBe("List, page 3");
    pass(1000);
    expect(leaf()).toBeNull();
  });

  it.each([false, true])("leaves nothing behind when closed from two pages in (wide: %s)", (isWide) => {
    setWide(isWide);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    openAt(0);
    const path = isWide ? [1, 2, 1, 0] : [1, 2, 3, 2, 1, 0];
    let from = 0;
    for (const index of path) {
      const side = index > from ? "next" : "previous";
      fireEvent.click(corner(side));
      expect(document.querySelectorAll("[data-side=front]")).toHaveLength(1);
      pass(100);
      arrive(index);
      pass(1000);
      from = index;
    }
    expect(title()).toBe("Dragons");
    const titles = [...document.querySelectorAll("h1, h2")].map((heading) => heading.textContent);
    expect(titles.filter((text) => text === "Contents")).toHaveLength(1);
    for (const heading of document.querySelectorAll("h2")) expect(heading.closest("[inert]")).toBeTruthy();
    expect(errors).not.toHaveBeenCalled();
  });

  it("follows a link from outside after going on and straight back", () => {
    openAt(3);
    press("Next: List, page 3");
    press("Previous: List, page 2");
    pass(1000);
    arrive(4);
    pass(1000);
    expect(title()).toBe("List, page 3");
  });

  it("stays when the link opens in a new tab", () => {
    openAt(3);
    press("Next: List, page 3", { metaKey: true });
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 2");
  });

  it("changes without turning when motion is reduced", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    openAt(3);
    press("Next: List, page 3");
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 3");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });

  it("only moves the focus to the other page of the same spread", () => {
    setWide(true);
    openAt(4);
    arrive(5);
    expect(leaf()).toBeNull();
    expect(document.activeElement?.textContent).toBe("List, page 4");
  });

  it("turns the cover as one board, and the paper in strips", () => {
    openAt(0);
    press("Next: Contents");
    expect(document.querySelectorAll("[data-strip]")).toHaveLength(1);
    arrive(1);
    pass(1000);
    press("Next: List");
    expect(document.querySelectorAll("[data-strip]").length).toBeGreaterThan(8);
  });
});

describe("the contents of a wide notebook", () => {
  const cells = () => [...document.querySelectorAll(".notebook")].filter((paper) => !paper.closest("[data-strip]"));

  it("are alone, with the inside of the cover on their left", async () => {
    setWide(true);
    openAt(1);
    expect(screen.getAllByRole("region")).toHaveLength(1);
    // Theirs, and the sliver of the page before that only a phone has.
    expect(cells()).toHaveLength(2);
    // Nothing to fold there, but the corner still closes the notebook.
    expect(corner("previous").childElementCount).toBe(0);
    fireEvent.click(corner("previous"));
    expect(push).toHaveBeenCalledWith(pathOf(0), { scroll: false });
    pass(1000);
    expect(title()).toBe("Dragons");
  });

  it("have no paper on the back of the cover, nor under it", () => {
    setWide(true);
    openAt(0);
    press("Next: Contents");
    expect(document.querySelector("[data-side=front]")).toBeTruthy();
    expect(document.querySelector("[data-side=back]")).toBeNull();
    pass(1000);
    arrive(1);
    press("Next: List");
    expect(document.querySelector("[data-side=back] h1")?.textContent).toBe("List");
    expect(leaf()).toBeTruthy();
  });
});

describe("turning a page by its corner", () => {
  it("turns on a click", () => {
    openAt(3);
    pull("next", 390, []);
    release(390);
    fireEvent.click(corner("next"));
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith(pathOf(4), { scroll: false });
    pass(1000);
    expect(title()).toBe("List, page 3");
    expect(leaf()).toBeNull();
  });

  it("follows the pointer, and turns once pulled far enough", () => {
    openAt(3);
    pull("next", 390, [350, 300]);
    expect(leaf()).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    pass(200);
    release(300);
    expect(push).toHaveBeenCalledWith(pathOf(4), { scroll: false });
    pass(1000);
    expect(title()).toBe("List, page 3");
  });

  it("goes back from the left corner", () => {
    openAt(3);
    pull("previous", 10, [100, 200]);
    pass(200);
    release(200);
    pass(1000);
    expect(push).toHaveBeenCalledWith(pathOf(2), { scroll: false });
    expect(title()).toBe("List");
  });

  it.each([
    ["barely pulled", [380, 360], 300],
    ["pulled, then put back a little", [300, 200, 240], 300],
    ["pulled, then flicked back", [100, 180], 20],
  ])("falls back when %s", (_, places, ms) => {
    openAt(3);
    pull("next", 390, places, ms);
    if (ms > 100) pass(200);
    release(places.at(-1) ?? 0);
    pass(1000);
    expect(push).not.toHaveBeenCalled();
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 2");
  });

  it("turns on a quick flick, however short", () => {
    openAt(3);
    pull("next", 390, [380, 360], 20);
    release(360);
    pass(1000);
    expect(title()).toBe("List, page 3");
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(document.body, { key: "Escape" })],
    ["the window losing the focus", () => fireEvent.blur(globalThis as unknown as Window)],
    ["the browser taking the touch", () => release(100, "pointercancel")],
  ])("falls back on %s", (_, stop) => {
    openAt(3);
    pull("next", 390, [100]);
    stop();
    pass(1000);
    expect(push).not.toHaveBeenCalled();
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 2");
  });

  it("lands when it was let go outside the window", () => {
    openAt(3);
    pull("next", 390, [200]);
    pass(200);
    pointer("pointermove", globalThis as unknown as Window, 150, { buttons: 0 });
    pass(1000);
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 3");
  });

  it("ignores a second finger, and the right mouse button", () => {
    openAt(3);
    pull("next", 390, [200]);
    pointer("pointerup", globalThis as unknown as Window, 0, { pointerId: 2 });
    pointer("pointerdown", corner("previous"), 10, { pointerId: 2, isPrimary: false });
    pass(1000);
    expect(leaf()).toBeTruthy();
    release(200);
    pass(1000);
    pointer("pointerdown", corner("next"), 390, { button: 2 });
    expect(leaf()).toBeNull();
  });

  it("changes the page on a click without lifting it when motion is reduced", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    openAt(3);
    pull("next", 390, [200]);
    expect(leaf()).toBeNull();
    release(390);
    fireEvent.click(corner("next"));
    expect(push).toHaveBeenCalledWith(pathOf(4), { scroll: false });
    expect(title()).toBe("List, page 3");
  });

  it("has no corner before the cover or after the last page, and no fold on the cover", () => {
    openAt(0);
    expect(corner("previous").className).toContain("hidden");
    expect(corner("next").childElementCount).toBe(0);
    pull("previous", 10, [200]);
    expect(leaf()).toBeNull();
    arrive(9);
    pass(1000);
    expect(corner("next").className).toContain("hidden");
    expect(corner("previous").childElementCount).toBe(1);
  });

  it("is only for pointers: the links do the same", () => {
    openAt(3);
    for (const side of ["previous", "next"]) {
      expect(corner(side).tabIndex).toBe(-1);
      expect(corner(side).getAttribute("aria-hidden")).toBe("true");
    }
  });
});

describe("turning a page with the arrow keys", () => {
  const key = (name: string, target: Element = document.body, init = {}) => fireEvent.keyDown(target, { key: name, ...init });

  it("goes on and back", () => {
    openAt(3);
    key("ArrowRight");
    expect(push).toHaveBeenLastCalledWith(pathOf(4), { scroll: false });
    pass(1000);
    arrive(4);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "List, page 3" }));
    key("ArrowLeft", document.activeElement ?? undefined);
    expect(push).toHaveBeenLastCalledWith(pathOf(3), { scroll: false });
    pass(1000);
    expect(title()).toBe("List, page 2");
  });

  it("does nothing before the cover, or after the last page", () => {
    openAt(0);
    key("ArrowLeft");
    arrive(9);
    pass(1000);
    key("ArrowRight");
    expect(push).not.toHaveBeenCalled();
  });

  it.each(["altKey", "ctrlKey", "metaKey", "shiftKey", "repeat"])("leaves the arrows alone with %s", (name) => {
    openAt(3);
    key("ArrowRight", document.body, { [name]: true });
    expect(push).not.toHaveBeenCalled();
  });

  it("leaves an arrow alone that something else has used, or with a page in the hand", () => {
    openAt(3);
    const used = (event: Event) => event.preventDefault();
    document.body.addEventListener("keydown", used);
    key("ArrowRight");
    document.body.removeEventListener("keydown", used);
    pull("next", 390, [300]);
    key("ArrowRight");
    expect(push).not.toHaveBeenCalled();
  });

  it("does nothing while writing the cover's message", () => {
    openAt(0);
    press("Edit cover");
    key("ArrowRight", screen.getByRole("textbox"));
    expect(push).not.toHaveBeenCalled();
  });
});

describe("turning a page by swiping", () => {
  const touch = { pointerType: "touch" };
  const page = () => screen.getByRole("heading", { level: 1 });
  const swipe = (places: [number, number][], ms = 300, target: Element = page()) => {
    pointer("pointerdown", target, places[0][0], { ...touch, clientY: places[0][1] });
    for (const [x, y] of places.slice(1)) {
      pass(ms);
      pointer("pointermove", globalThis as unknown as Window, x, { ...touch, clientY: y });
    }
  };
  const lift = (x: number) => {
    pass(200);
    pointer("pointerup", globalThis as unknown as Window, x, touch);
    pass(1000);
  };

  it("lifts the page from anywhere on it, and turns it", () => {
    openAt(3);
    swipe([[250, 100], [230, 102], [120, 110]]);
    expect(leaf()).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    lift(120);
    expect(push).toHaveBeenCalledWith(pathOf(4), { scroll: false });
    expect(title()).toBe("List, page 3");
  });

  it.each([false, true])("goes back the other way (wide: %s)", (isWide) => {
    setWide(isWide);
    openAt(5);
    swipe([[100, 100], [120, 100], [260, 100]]);
    lift(260);
    expect(push).toHaveBeenCalledWith(pathOf(isWide ? 2 : 4), { scroll: false });
  });

  it("puts the page back after a short swipe, or one taken back", () => {
    openAt(3);
    swipe([[250, 100], [230, 100], [210, 100]]);
    lift(210);
    swipe([[250, 100], [230, 100], [100, 100], [180, 100]]);
    lift(180);
    expect(push).not.toHaveBeenCalled();
    expect(leaf()).toBeNull();
    expect(title()).toBe("List, page 2");
  });

  it("leaves scrolling, a second finger and the mouse alone", () => {
    openAt(3);
    swipe([[250, 100], [245, 130], [100, 200]]);
    expect(leaf()).toBeNull();
    pointer("pointerup", globalThis as unknown as Window, 100, touch);
    pointer("pointerdown", page(), 250, touch);
    pointer("pointerdown", page(), 100, { ...touch, pointerId: 2, isPrimary: false });
    pointer("pointermove", globalThis as unknown as Window, 100, touch);
    expect(leaf()).toBeNull();
    pointer("pointerdown", page(), 250);
    pointer("pointermove", globalThis as unknown as Window, 100);
    expect(leaf()).toBeNull();
  });

  it("does nothing past the first and last pages", () => {
    openAt(0);
    swipe([[100, 100], [130, 100], [300, 100]]);
    lift(300);
    arrive(9);
    pass(1000);
    swipe([[300, 100], [270, 100], [100, 100]]);
    lift(100);
    expect(push).not.toHaveBeenCalled();
    expect(leaf()).toBeNull();
  });

  it("changes the page after the swipe when motion is reduced", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    openAt(3);
    swipe([[250, 100], [230, 100], [210, 100]]);
    lift(210);
    expect(push).not.toHaveBeenCalled();
    swipe([[250, 100], [230, 100], [120, 100]]);
    expect(leaf()).toBeNull();
    expect(push).not.toHaveBeenCalled();
    lift(120);
    expect(push).toHaveBeenCalledTimes(1);
    expect(title()).toBe("List, page 3");
  });

  it("leaves a zoomed page to be moved around", () => {
    vi.stubGlobal("visualViewport", { scale: 2, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    openAt(3);
    swipe([[250, 100], [230, 100], [120, 100]]);
    lift(120);
    expect(push).not.toHaveBeenCalled();
  });
});

it("gives the focus back to the reading list's line after its review", () => {
  const year = journalPages(2026, [
    { slug: "reading-list", title: "Reading list", isBuilt: true },
    { slug: "reviews", title: "Book reviews", isBuilt: true, reviews: [{ id: "r1", title: "Emma" }, { id: "r2", title: "Dune" }] },
  ]);
  const readingList = ["Emma", "Dune"].map((name, index) => ({ id: `r${index + 1}`, bookId: "b", title: name, authors: [], formats: [], started: null, finished: "3 Jan", rating: null }));
  const at = (path: string) => (
    <NotebookProvider>
      <Journal key={path} year={2026} current={2026} pages={structuredClone(year)} path={path} coverMessage='Dragons' readingList={readingList} />
    </NotebookProvider>
  );
  const shown = render(at("/journal/2026/reading-list"));
  shown.rerender(at("/journal/2026/reviews/r2"));
  pass(3000);
  expect(document.activeElement?.tagName).toBe("H1");
  shown.rerender(at("/journal/2026/reading-list"));
  pass(3000);
  expect(document.activeElement?.getAttribute("href")).toBe("/journal/2026/reviews/r2");
  shown.rerender(at("/journal/2026/contents"));
  pass(3000);
  expect(document.activeElement?.tagName).toBe("H1");
});
