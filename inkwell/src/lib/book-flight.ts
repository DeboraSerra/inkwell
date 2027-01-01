import type { BookFlight, PlacedBook, ShelfSpot } from "@/types/welcome.type";

// Where a book is on its shelf now. `offset…` sizes are its own, before it's turned.
export function shelfSpot(place: HTMLElement, { look, lean }: Pick<PlacedBook, "look" | "lean">): ShelfSpot {
  const { left, top, width, height } = place.getBoundingClientRect();
  const isLying = look === "lying";
  return {
    x: left + width / 2,
    y: top + height / 2,
    length: isLying ? place.offsetWidth : place.offsetHeight,
    thickness: isLying ? place.offsetHeight : place.offsetWidth,
    turn: isLying ? -90 : lean,
    isFacingOut: look === "cover",
  };
}

const MARGIN = 16;
// Above an open book, for the button that puts it back.
const TOP = 60;
// Narrower than this, only the page fits, and the open cover is past the window's side.
const TWO_PAGES = 760;
// Inside a cover shorter than this, the library's card would hang out.
const CARD = 480;
const TOWARD_READER = 1.18;

// A book's way from its shelf to open in the middle of the window: in its place, drawn out,
// turned to its cover, then moved so it opens in the middle. All from the middle of its
// back's edge, which is what's on the shelf unless it faces out.
export function bookFlight(spot: ShelfSpot, view: Readonly<{ width: number; height: number }>): BookFlight {
  const isOnePage = view.width < TWO_PAGES;
  const tallest = view.height - TOP - MARGIN;
  const width = isOnePage ? view.width - 2 * MARGIN : Math.min(460, view.width / 2 - 2 * MARGIN, tallest * 0.74);
  const height = Math.min(tallest, width * (isOnePage ? 1.62 : 1.42));
  const depth = Math.round(height * 0.12);
  const place = (x: number, y: number, turn: number, wide: number, tall: number, isShowingCover: boolean) =>
    `translate(${x.toFixed(1)}px, ${(y - height / 2).toFixed(1)}px) rotate(${turn}deg) scale(${wide.toFixed(4)}, ${tall.toFixed(4)}) perspective(1900px) translateZ(${isShowingCover ? -depth / 2 : 0}px) rotateY(${isShowingCover ? 0 : 90}deg)`;
  const cover = (angle: number) => `translateZ(${depth / 2}px) rotateY(${angle}deg)`;
  const { isFacingOut } = spot;
  const wide = spot.thickness / (isFacingOut ? width : depth);
  const tall = spot.length / height;
  const x = isFacingOut ? spot.x - spot.thickness / 2 : spot.x;
  const drawnX = isFacingOut ? spot.x - (spot.thickness * TOWARD_READER) / 2 : spot.x;
  const middle = TOP + tallest / 2;
  return {
    width,
    height,
    depth,
    isOnePage,
    hasCardInCover: !isOnePage && height >= CARD,
    coverFrames: [cover(0), cover(0), cover(0), cover(-180)],
    frames: [
      place(x, spot.y, spot.turn, wide, tall, isFacingOut),
      place(drawnX, spot.y - spot.length * 0.08, spot.turn, wide * TOWARD_READER, tall * TOWARD_READER, isFacingOut),
      place((view.width - width) / 2, middle, 0, 1, 1, true),
      place(isOnePage ? MARGIN : view.width / 2, middle, 0, 1, 1, true),
    ],
  };
}
