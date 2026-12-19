import { afterEach, describe, expect, it, vi } from "vitest";
import { refocusShelfIfLost } from "@/components/pages/books/shelves/shelf-focus";

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const page = () => {
  document.body.innerHTML = `<div data-shelf-panel tabindex="0">Shelf</div><button>Other</button>`;
  return {
    panel: document.querySelector<HTMLElement>("[data-shelf-panel]"),
    other: document.querySelector("button"),
  };
};

const shelf = () => {
  document.body.innerHTML = `<div data-shelf-panel tabindex="0"><ul>
    <li data-shelf-card id="a"><button role="checkbox">A</button></li>
    <li data-shelf-card id="b"><button role="checkbox">B</button></li>
    <li data-shelf-card id="c"><button role="checkbox" disabled>C</button><button>C menu</button></li>
  </ul></div>`;
  const card = (id: string) => document.getElementById(id) as HTMLElement;
  return { card, control: (id: string) => card(id).querySelector("button") };
};

describe("refocusShelfIfLost from a removed card", () => {
  it("focuses the next card's checkbox", async () => {
    const { card, control } = shelf();
    control("a")?.focus();
    refocusShelfIfLost(card("a"));
    card("a").remove();
    await nextFrame();
    expect(document.activeElement).toBe(control("b"));
  });

  it("focuses the previous card when the last one goes", async () => {
    const { card, control } = shelf();
    card("c").querySelector<HTMLElement>("button:not([disabled])")?.focus();
    refocusShelfIfLost(card("c"));
    card("c").remove();
    await nextFrame();
    expect(document.activeElement).toBe(control("b"));
  });

  it("focuses a card's menu when its checkbox is disabled", async () => {
    const { card, control } = shelf();
    control("b")?.focus();
    refocusShelfIfLost(card("b"));
    card("b").remove();
    await nextFrame();
    expect(document.activeElement?.textContent).toBe("C menu");
  });

  it("focuses the panel when no card is left", async () => {
    const { card, control } = shelf();
    control("a")?.focus();
    refocusShelfIfLost(card("a"));
    document.querySelector("ul")?.remove();
    await nextFrame();
    expect(document.activeElement).toBe(document.querySelector("[data-shelf-panel]"));
  });

  it("does nothing when nothing had focus, as when a new shelf replaces the cards", async () => {
    const { card } = shelf();
    refocusShelfIfLost(card("a"));
    card("a").remove();
    await nextFrame();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("refocusShelfIfLost from the selection bar", () => {
  it("focuses the first card", async () => {
    const { control } = shelf();
    const bar = document.createElement("button");
    document.body.append(bar);
    bar.focus();
    refocusShelfIfLost();
    bar.remove();
    await nextFrame();
    expect(document.activeElement).toBe(control("a"));
  });
});

describe("refocusShelfIfLost", () => {
  it("moves focus to the shelf's panel when the focused control is removed", async () => {
    const { panel, other } = page();
    other?.focus();
    refocusShelfIfLost();
    other?.remove();
    await nextFrame();
    expect(document.activeElement).toBe(panel);
  });

  it("leaves focus alone when nothing had it, as on a page load", async () => {
    page();
    refocusShelfIfLost();
    await nextFrame();
    expect(document.activeElement).toBe(document.body);
  });

  it("leaves focus where the reader put it", async () => {
    const { other } = page();
    other?.focus();
    refocusShelfIfLost();
    await nextFrame();
    expect(document.activeElement).toBe(other);
  });

  it("does nothing without a shelf", async () => {
    document.body.innerHTML = "<p>Settings</p>";
    refocusShelfIfLost();
    await nextFrame();
    expect(document.activeElement).toBe(document.body);
  });
});
