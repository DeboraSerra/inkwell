// What uses the left and right arrows itself while it has the focus.
const USES_ARROWS = [
  "input",
  "textarea",
  "select",
  "audio",
  "video",
  "[contenteditable]:not([contenteditable=false])",
  "[data-uses-arrows]",
  ...[
    "textbox",
    "searchbox",
    "combobox",
    "spinbutton",
    "slider",
    "listbox",
    "menu",
    "menubar",
    "tablist",
    "radiogroup",
    "toolbar",
    "tree",
    "grid",
    "dialog",
    "alertdialog",
  ].map((role) => `[role=${role}]`),
].join(",");

// What a finger moves sideways itself, or that turns the page its own way. A
// dialog opened from a page is over the notebook, but its events still reach it.
const USES_SWIPES = "input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=slider], [data-corner], [role=dialog], [role=alertdialog]";

const elementOf = (target: EventTarget | null) => (target instanceof Element ? target : null);

// Whether an element, or one it's in, has more to show by scrolling sideways.
// Not the app's own page, which a turning page can stick out of.
const scrollsSideways = (element: Element | null): boolean => {
  if (!element || element.matches("main, body")) return false;
  const canScroll = element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX);
  return canScroll || scrollsSideways(element.parentElement);
};

// The closest of these it's in, but not the dialog the public home page's notebook is
// open in (F32e): what's pressed there is the notebook's.
const isIn = (element: Element, those: string) => {
  const found = element.closest(those);
  return found !== null && found.querySelector("[data-journal]") === null;
};

export const usesArrows = (target: EventTarget | null) => {
  const element = elementOf(target);
  return element !== null && (isIn(element, USES_ARROWS) || scrollsSideways(element));
};

export const usesSwipes = (target: EventTarget | null) => {
  const element = elementOf(target);
  return element !== null && (isIn(element, USES_SWIPES) || scrollsSideways(element));
};

// Where a finger is going, once it has moved enough to tell.
const TELLING = 10;
export const directionOf = (x: number, y: number) => {
  if (Math.max(Math.abs(x), Math.abs(y)) < TELLING) return undefined;
  if (Math.abs(x) < Math.abs(y) * 1.5) return "other";
  return x < 0 ? "next" : "previous";
};
