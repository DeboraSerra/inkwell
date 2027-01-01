import { afterEach, describe, expect, it, vi } from "vitest";
import { directionOf, usesArrows, usesSwipes } from "@/lib/page-gestures";

const within = (html: string) => {
  document.body.innerHTML = `<main>${html}</main>`;
  return document.querySelector("[data-here]") ?? document.querySelector("main > *");
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("usesArrows", () => {
  it.each([
    "<input>",
    "<textarea></textarea>",
    "<select></select>",
    "<div contenteditable='true'><b data-here>a</b></div>",
    ...["menu", "tablist", "slider", "dialog", "alertdialog", "listbox", "radiogroup", "grid"].map(
      (role) => `<div role="${role}"><button data-here>a</button></div>`,
    ),
  ])("leaves the arrows to %s", (html) => {
    expect(usesArrows(within(html))).toBe(true);
  });

  it.each(["<a href='/'>a</a>", "<button>a</button>", "<h1 tabindex='-1'>a</h1>", "<p contenteditable='false'>a</p>"])("takes them from %s", (html) => {
    expect(usesArrows(within(html))).toBe(false);
  });

  it("takes them from the dialog a notebook is open in, but not from a field there", () => {
    const open = (inside: string) => within(`<div role="dialog"><div data-journal>${inside}</div></div>`);
    expect(usesArrows(open("<a href='/' data-here>a</a>"))).toBe(false);
    expect(usesSwipes(open("<p data-here>a</p>"))).toBe(false);
    expect(usesArrows(open("<input data-here>"))).toBe(true);
  });

  it("takes them when nothing has the focus", () => {
    expect(usesArrows(document.body)).toBe(false);
    expect(usesArrows(null)).toBe(false);
  });
});

describe("usesSwipes", () => {
  it("leaves fields, sliders and corners alone, but not links", () => {
    expect(usesSwipes(within("<input type='range'>"))).toBe(true);
    expect(usesSwipes(within("<div role='slider'><i data-here></i></div>"))).toBe(true);
    expect(usesSwipes(within("<button data-corner='next'></button>"))).toBe(true);
    expect(usesSwipes(within("<div role='dialog'><button></button></div>"))).toBe(true);
    expect(usesSwipes(within("<a href='/'>a</a>"))).toBe(false);
  });

  it("leaves what scrolls sideways alone, but not the app's own page", () => {
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(500);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    expect(usesSwipes(within("<div style='overflow-x: auto'><p data-here>a</p></div>"))).toBe(true);
    expect(usesSwipes(within("<div style='overflow-x: hidden'><p data-here>a</p></div>"))).toBe(false);
    const inside = within("<p>a</p>");
    document.querySelector("main")?.setAttribute("style", "overflow-x: auto");
    expect(usesSwipes(inside)).toBe(false);
  });
});

describe("directionOf", () => {
  it("waits for enough of a move, then tells sideways from the rest", () => {
    expect(directionOf(-6, 4)).toBeUndefined();
    expect(directionOf(-20, 5)).toBe("next");
    expect(directionOf(20, -5)).toBe("previous");
    expect(directionOf(-12, 10)).toBe("other");
    expect(directionOf(2, 30)).toBe("other");
  });
});
