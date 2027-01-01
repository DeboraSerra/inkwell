import type { BookPose, FreeShelf, PlacedBook, PublicBook, RoomShelves } from "@/types/welcome.type";

// Measured in the drawing of the pictures in public/assets/library, so they change together.
// What's free is what the objects and the hanging vines leave.
export const WIDE_SHELVES: RoomShelves = {
  thinnest: 0.083,
  middle: 1,
  width: 4.16,
  height: 2.6,
  shelves: [
    { y: 1.62, from: -1.55, to: -1.09, wall: "left", poses: ["stand", "stand", "stand", "lean"] },
    { y: 1.62, from: 0.765, to: 1.22, wall: "left", poses: ["stand", "stand", "face"] },
    { y: 1.22, from: -1.33, to: -0.765, wall: "right", poses: ["stand", "stand", "stand", "face"] },
    { y: 1.22, from: 1.08, to: 1.26, wall: "left", poses: ["stand", "stand"] },
    { y: 0.82, from: -1.55, to: -1, wall: "left", poses: ["stand", "stand", "pile"] },
    { y: 0.82, from: 0.765, to: 1.27, wall: "left", poses: ["stand", "stand", "pair"] },
    { y: 0.42, from: -1.26, to: -0.765, wall: "right", poses: ["stand", "stand", "stand", "lean"] },
    { y: 0.42, from: 0.765, to: 1.55, wall: "right", poses: ["stand", "stand", "lean", "face"] },
    // The bookcases cut off by the window's sides, so from their inner wall. Vines hang over
    // the second one, down to a lying book.
    { y: 1.62, from: -2.46, to: -1.67, wall: "right", poses: ["stand", "stand", "stand", "stand", "stand"] },
    { y: 0.82, from: -2.46, to: -1.67, wall: "right", poses: ["stand", "flat"] },
    { y: 0.42, from: -2.46, to: -1.67, wall: "right", poses: ["stand", "stand", "pile"] },
    { y: 1.62, from: 1.67, to: 2.46, wall: "left", poses: ["stand", "stand", "face", "stand"] },
    { y: 0.82, from: 1.67, to: 2.46, wall: "left", poses: ["stand", "stand", "stand", "lean", "stand"] },
    { y: 0.42, from: 1.67, to: 2.46, wall: "left", poses: ["pair", "stand", "stand", "stand"] },
  ],
};

export const TALL_SHELVES: RoomShelves = {
  thinnest: 0.1,
  middle: 1.05,
  width: 1.2569,
  height: 2.72,
  shelves: [
    { y: 0.7, from: -0.555, to: 0.27, wall: "left", poses: ["stand", "stand", "stand", "stand", "lean", "face"] },
    { y: 0.3, from: -0.3, to: 0.555, wall: "right", poses: ["stand", "stand", "stand", "stand", "lean", "pile"] },
  ],
};

const GAP = 0.004;
const COVER = { width: 0.19, height: 0.285 };
const LEAN = 9;
const BOOKS_IN: Readonly<Record<BookPose, number>> = { stand: 1, lean: 1, face: 1, flat: 1, pair: 2, pile: 3 };

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

// A number for each book, always the same, so it looks the same wherever it's put.
export const bookNumber = ({ id }: PublicBook) => [...id].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 9973, 7);

// Thicker with more pages, and never too thin to tap.
const spineSize = (book: PublicBook, thinnest: number) => ({
  width: between(thinnest, 0.05 + (book.pageCount ?? 320) * 0.0001, 0.108),
  height: 0.245 + (bookNumber(book) % 6) * 0.009,
});

// The books of one shelf, from its left end at 0. `thin` narrows the standing ones.
function lineUp(groups: readonly { pose: BookPose; books: readonly PublicBook[] }[], thinnest: number, thin: number): { placed: Omit<PlacedBook, "shelf">[]; end: number } {
  const placed: Omit<PlacedBook, "shelf">[] = [];
  let end = 0;
  let before = 0;
  for (const { pose, books } of groups) {
    if (pose === "face") {
      placed.push({ book: books[0], look: "cover", x: end + GAP * 3, y: 0, ...COVER, lean: 0 });
      end += COVER.width + GAP * 6;
      before = COVER.height;
    } else if (pose === "flat" || pose === "pair" || pose === "pile") {
      // The largest at the bottom.
      const lying = books.map((book) => ({ book, ...spineSize(book, thinnest) })).sort((one, two) => two.height - one.height);
      const longest = lying[0].height;
      let y = 0;
      for (const { book, width, height } of lying) {
        placed.push({ book, look: "lying", x: end + GAP * 3 + ((longest - height) * (bookNumber(book) % 5)) / 4, y, width: height, height: Math.max(thinnest, width * 0.92), lean: 0 });
        y += Math.max(thinnest, width * 0.92);
      }
      end += longest + GAP * 6;
      before = y;
    } else {
      const { width, height } = spineSize(books[0], thinnest);
      const isLeaning = pose === "lean" && before > 0;
      const angle = isLeaning ? (LEAN * Math.PI) / 180 : 0;
      // Its corner touches the book before, or its side touches that book's top.
      const x = end + (before < height * Math.cos(angle) ? before * Math.tan(angle) : height * Math.sin(angle));
      placed.push({ book: books[0], look: "spine", x, y: 0, width: width * thin, height, lean: isLeaning ? -LEAN : 0 });
      end = x + width * thin * Math.cos(angle) + GAP;
      before = isLeaning ? 0 : height;
    }
  }
  return { placed, end };
}

// Google has a picture saying there's no cover, at an address like any other's.
const mayLackCover = ({ coverUrl }: PublicBook) => coverUrl === null || coverUrl.startsWith("https://books.google.com/");

// The next books of `left`, taken from it. One facing out has a sure cover, if any does.
function takeBooks(left: PublicBook[], pose: BookPose): PublicBook[] {
  if (pose !== "face") return left.splice(0, BOOKS_IN[pose]);
  return left.splice(Math.max(0, left.findIndex((book) => !mayLackCover(book))), 1);
}

// Fills a shelf with the first books of `left`, and takes them from it.
function fillShelf({ y, from, to, wall, poses }: FreeShelf, thinnest: number, left: PublicBook[]): PlacedBook[] {
  const groups = poses.map((pose) => ({ pose, books: takeBooks(left, pose) })).filter(({ books }) => books.length > 0);
  const line = lineUp(groups, thinnest, 1);
  const spines = line.placed.reduce((sum, { look, width }) => (look === "spine" ? sum + width : sum), 0);
  const tooWide = Math.max(0, line.end - (to - from));
  const { placed } = tooWide > 0 && spines > 0 ? lineUp(groups, thinnest, 1 - tooWide / spines) : line;
  return placed.map((one) => ({
    ...one,
    shelf: y,
    x: wall === "left" ? from + one.x : to - one.x - one.width,
    lean: wall === "left" ? one.lean : -one.lean,
  }));
}

// Which book goes where in a room. One with fewer places than books shows the first ones.
export function placeBooks({ shelves, thinnest }: RoomShelves, books: readonly PublicBook[]): PlacedBook[] {
  const left = [...books];
  return shelves.flatMap((shelf) => fillShelf(shelf, thinnest, left));
}

// The camera is level with this height, and books stand a little behind the shelf's edge, so
// they look a little smaller and nearer to it. Above it, the edge hides their feet.
const EYE = 1.2;
const DEPTH = 0.987;

// Where a book is on the room's picture, in percentages of the picture's sides.
export function onPicture({ middle, width, height }: RoomShelves, { shelf, x, y, ...book }: PlacedBook) {
  const foot = Math.max(EYE + (shelf - EYE) * DEPTH, shelf + 0.003);
  return {
    left: 50 + ((x * DEPTH) / width) * 100,
    bottom: 50 + ((foot + y * DEPTH - middle) / height) * 100,
    width: ((book.width * DEPTH) / width) * 100,
    height: ((book.height * DEPTH) / height) * 100,
  };
}

// How much of a spine is between its bands.
const SPINE_TITLE = 0.84;
const TITLE_SIZES = [0.039, 0.036, 0.033, 0.03, 0.028, 0.026, 0.024];
// How wide a letter of a title is, for its size, well over the average, since a word is never broken.
const LETTER = 0.68;

const linesOf = (title: string, letters: number) => {
  let lines = 1;
  let used = 0;
  for (const word of title.split(/\s+/)) {
    if (word.length > letters) return Infinity;
    const withWord = used === 0 ? word.length : used + 1 + word.length;
    if (withWord > letters) lines++;
    used = withWord > letters ? word.length : withWord;
  }
  return lines;
};

// The largest size a title fits its spine at, in one or two lines, in the room's units. One
// too long for any is at the smallest, and cut.
export function titleSize({ book, look, width, height }: PlacedBook): number {
  const [length, thickness] = look === "lying" ? [width, height] : [height, width];
  const fits = (size: number) => {
    const lines = linesOf(book.title, Math.floor((length * SPINE_TITLE) / (size * LETTER)));
    return lines <= 2 && lines * size * 1.1 <= thickness * 0.94;
  };
  return TITLE_SIZES.find(fits) ?? TITLE_SIZES[TITLE_SIZES.length - 1];
}
