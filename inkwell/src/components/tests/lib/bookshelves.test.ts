import { describe, expect, it } from "vitest";
import { onPicture, placeBooks, TALL_SHELVES, titleSize, WIDE_SHELVES } from "@/lib/bookshelves";
import type { PlacedBook, PublicBook } from "@/types/welcome.type";

const books = (pageCount: number | null, count = 56): PublicBook[] =>
  Array.from({ length: count }, (_, index) => ({ id: `book-${index * 37}`, title: `Book ${index}`, authors: ["Ann"], coverUrl: null, pageCount, publishedYear: null, length: null, genre: null, trope: null, tags: [], description: null }));

// The left and right ends of a book, its lean included.
const ends = ({ x, width, height, lean }: PlacedBook) => {
  const angle = (Math.abs(lean) * Math.PI) / 180;
  if (lean < 0) return [x - height * Math.sin(angle), x + width * Math.cos(angle)];
  return [x + width - width * Math.cos(angle), x + width + height * Math.sin(angle)];
};

describe("placeBooks", () => {
  it("has a place for all 56 on a computer, and for fewer on a phone, each once", () => {
    expect(new Set(placeBooks(WIDE_SHELVES, books(300)).map(({ book }) => book.id)).size).toBe(56);
    expect(placeBooks(TALL_SHELVES, books(300))).toHaveLength(14);
  });

  it.each([60, 300, 1200, null])("keeps books of %s pages in the free part of their shelf, none over another", (pageCount) => {
    for (const { shelves, ...room } of [WIDE_SHELVES, TALL_SHELVES]) {
      for (const shelf of shelves) {
        const placed = placeBooks({ ...room, shelves: [shelf] }, books(pageCount));
        for (const one of placed) {
          const [left, right] = ends(one);
          expect(left).toBeGreaterThan(shelf.from - 0.001);
          expect(right).toBeLessThan(shelf.to + 0.001);
          expect(one.y + one.height).toBeLessThan(0.33);
        }
        const onBoard = placed.filter(({ y }) => y === 0).sort((one, two) => one.x - two.x);
        for (const [index, one] of onBoard.slice(1).entries()) if (one.lean === 0 && onBoard[index].lean === 0) expect(one.x).toBeGreaterThan(onBoard[index].x + onBoard[index].width);
      }
    }
  });

  it("faces out a book whose cover is sure to be one, when there is any", () => {
    const google = books(300).map((book) => ({ ...book, coverUrl: "https://books.google.com/books/content?id=a" }));
    const facing = (own: PublicBook[]) => placeBooks(TALL_SHELVES, own).filter(({ look }) => look === "cover").map(({ book }) => book.id);
    expect(facing(google.with(40, { ...google[40], coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg" }))).toEqual([google[40].id]);
    expect(facing(google)).toHaveLength(1);
  });

  it("does with fewer books, or none", () => {
    expect(placeBooks(WIDE_SHELVES, books(300, 3))).toHaveLength(3);
    expect(placeBooks(WIDE_SHELVES, [])).toEqual([]);
  });
});

it("puts books on the shelf in the picture", () => {
  const [first] = placeBooks(WIDE_SHELVES, books(300));
  const { left, bottom } = onPicture(WIDE_SHELVES, first);
  expect(left).toBeCloseTo(13.2, 1);
  expect(bottom).toBeCloseTo(73.96, 1);
});

it("writes a title as large as fits its spine, and never breaks a word", () => {
  const spine = (title: string): PlacedBook => ({ book: { ...books(300, 1)[0], title }, look: "spine", shelf: 0, x: 0, y: 0, width: 0.08, height: 0.26, lean: 0 });
  const [short, word, long, endless] = ["Dune", "Alchemised", "A Court of Frost and Starlight", "word ".repeat(30)].map((title) => titleSize(spine(title)));
  expect(short).toBeGreaterThan(long);
  expect(word * 0.68 * 10).toBeLessThanOrEqual(0.26 * 0.84);
  expect(endless).toBe(0.024);
  expect(titleSize({ ...spine("Dune"), look: "lying", width: 0.26, height: 0.08 })).toBe(short);
});
