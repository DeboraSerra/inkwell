// Marks the shelf's tab panel and its cards: when the control that had focus
// is removed (a moved or deleted card, the selection bar after a bulk action),
// focus goes to a nearby card, or to the panel when no card is left.
const SHELF_PANEL_ATTRIBUTE = "data-shelf-panel";
const SHELF_CARD_ATTRIBUTE = "data-shelf-card";
// A card's first control that can take focus: its checkbox, or its menu
// button when the checkbox is disabled (the selection limit).
const CARD_CONTROL = ':is([role="checkbox"], button):not([disabled], [data-disabled])';

const siblings = (item: Element, step: "nextElementSibling" | "previousElementSibling") => {
  const found: Element[] = [];
  for (let sibling = item[step]; sibling; sibling = sibling[step]) found.push(sibling);
  return found;
};

const controlIn = (card: Element) => card.querySelector<HTMLElement>(CARD_CONTROL);

const firstCardControl = (panel: Element | null) => {
  const cards = panel?.querySelectorAll(`[${SHELF_CARD_ATTRIBUTE}]`) ?? [];
  for (const card of cards) {
    const control = controlIn(card);
    if (control) return control;
  }
  return null;
};

// Call from a layout effect's cleanup, which runs before React removes the
// element, so it can tell whether something had focus: nothing focused (a
// page load, or cards replaced by a new shelf) leaves focus alone. A removed
// card passes itself, and focus goes to the nearest card after it, then
// before it; otherwise to the first card. After the next paint, so React has
// removed the old controls, and only when focus fell to the page itself:
// anything the reader focused meanwhile is kept.
export function refocusShelfIfLost(removedCard?: Element | null) {
  const before = document.activeElement;
  if (!before || before === document.body) return;
  const neighbors = removedCard
    ? [...siblings(removedCard, "nextElementSibling"), ...siblings(removedCard, "previousElementSibling")]
    : [];
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const panel = document.querySelector<HTMLElement>(`[${SHELF_PANEL_ATTRIBUTE}]`);
    const nearby = neighbors.filter((card) => card.isConnected).map(controlIn).find(Boolean);
    (nearby ?? firstCardControl(panel) ?? panel)?.focus();
  });
}
