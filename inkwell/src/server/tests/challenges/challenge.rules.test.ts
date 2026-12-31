import { describe, expect, it } from "vitest";
import { AUTHORS_PER_CARD, cardTropes, countFillable, fillSquares, fits, genresOf, isDrawnCard, newAuthors, newSquares, titleLetter, tropeGenres } from "@/server/challenges/challenge.rules";
import { pickSome } from "@/server/challenges/pick.rules";
import type { ChallengeBook } from "@/types/challenges.type";
import { bookWith } from "./book-with";

describe("titleLetter", () => {
  it.each([
    ["Dune", "D"],
    ["the Hobbit", "H"],
    ["A Court of Thorns and Roses", "C"],
    ["An Ember in the Ashes", "E"],
    ["Anathem", "A"],
    ["Theo", "T"],
    ["A", "A"],
    ["Élan", "E"],
    ["“The Raven”", "R"],
    ["The 'Salem Witch", "S"],
    ["'Salem's Lot", "S"],
    ["1984", null],
    ["The 100", null],
    ["Война и мир", null],
    ["", null],
  ])("%s counts for %s", (title, letter) => expect(titleLetter(title)).toBe(letter));
});

it("has a square for each letter of the alphabet", () => {
  const squares = newSquares();
  expect(squares).toHaveLength(26);
  expect([squares[0], squares[25]]).toEqual([{ place: 1, asks: "A" }, { place: 26, asks: "Z" }]);
});

describe("fillSquares", () => {
  const read = (id: string, title: string) => ({
    read: { id, title, bookId: `book-${id}`, coverUrl: null },
    book: bookWith({ title }),
  });
  const alphabet = { kind: "ALPHABET", genre: "" } as const;
  const reads = [read("r1", "Dune"), read("r2", "Dracula"), read("r3", "Emma")];

  it("puts in the first book finished that fits, and leaves the rest open", () => {
    const squares = [{ place: 3, asks: "C" }, { place: 4, asks: "D" }, { place: 5, asks: "E" }];
    expect(fillSquares(alphabet, squares, reads).map((one) => [one.asks, one.read?.title])).toEqual([["C", undefined], ["D", "Dune"], ["E", "Emma"]]);
  });

  it("never puts one read in two squares", () => {
    const twice = [{ place: 1, asks: "D" }, { place: 2, asks: "D" }, { place: 3, asks: "D" }];
    expect(fillSquares(alphabet, twice, reads).map((one) => one.read?.id)).toEqual(["r1", "r2", undefined]);
  });
});

describe("filling a card whose squares a book can fit several of", () => {
  const bingo = { kind: "BINGO", genre: "" } as const;
  const read = (id: string, tags: string[], known: Partial<ChallengeBook> = {}, bookId = id) => ({
    read: { id, title: id, bookId, coverUrl: null },
    book: bookWith({ title: "Some Book Here", tags, read: { days: null }, ...known }),
  });
  const card = (...asks: string[]) => asks.map((one, index) => ({ place: index + 1, asks: one }));
  const filled = (squares: ReturnType<typeof card>, reads: ReturnType<typeof read>[], tbr: ChallengeBook[] = []) =>
    fillSquares(bingo, squares, reads, tbr).map((one) => one.read?.id);

  it("fills first the square the fewest books of the TBR fit", () => {
    const squares = card("A printed book", "A true story");
    const printed = bookWith({ formats: ["PHYSICAL"] });
    const memoir = bookWith({ tags: ["memoir"] });
    const yardSale = read("yard sale", ["memoir"], { formats: ["PHYSICAL"] });
    expect(filled(squares, [yardSale], [printed, printed, memoir])).toEqual([undefined, "yard sale"]);
    expect(filled(squares, [yardSale], [printed, memoir, memoir])).toEqual(["yard sale", undefined]);
    expect(filled(squares, [yardSale])).toEqual(["yard sale", undefined]);
  });

  it("counts the squares a TBR could fill, each book in only one", () => {
    const squares = card("Makes you laugh", "A true story", "A printed book");
    const [both, comedy] = [bookWith({ tags: ["memoir", "humor"] }), bookWith({ tags: ["humor"] })];
    expect([[], [both], [both, both], [both, comedy], [comedy, comedy]].map((books) => countFillable(bingo, squares, books))).toEqual([0, 1, 2, 2, 1]);
  });

  it("moves a book to another it fits when that lets one more be filled", () => {
    const squares = card("Makes you laugh", "A true story");
    const [both, comedy] = [read("both", ["memoir", "humor"]), read("comedy", ["humor"])];
    expect(filled(squares, [both, comedy])).toEqual(["comedy", "both"]);
    expect(filled(squares, [comedy, both])).toEqual(["comedy", "both"]);
  });

  it("moves several, one after another", () => {
    const squares = card("Makes you laugh", "Magic", "Sports");
    const reads = [read("a", ["humor", "magic"]), read("b", ["magic", "sports"]), read("c", ["humor"])];
    expect(new Set(filled(squares, reads))).toEqual(new Set(["a", "b", "c"]));
  });

  it("has a book only once, though it was read twice", () => {
    const reads = [read("first", ["humor", "magic"], {}, "book"), read("again", ["humor", "magic"], { isReread: true }, "book")];
    expect(filled(card("Makes you laugh", "Magic"), reads)).toEqual(["first", undefined]);
    expect(filled(card("Makes you laugh", "A reread"), reads, [bookWith({ tags: ["humor"] })])).toEqual([undefined, "again"]);
  });

  it("leaves a square open when no book is left for it", () => {
    expect(filled(card("Makes you laugh", "Magic"), [read("a", ["humor"]), read("b", ["humor"])])).toEqual(["a", undefined]);
  });
});

describe("pickSome", () => {
  it("picks by chance, each once, and no more than there are", () => {
    expect(pickSome(["a", "b", "c", "d"], 3, (below) => below - 1)).toEqual(["d", "c", "b"]);
    expect(pickSome(["a", "b"], 5, () => 0)).toEqual(["a", "b"]);
    expect(pickSome([], 5, () => 0)).toEqual([]);
  });
});

describe("the tropes", () => {
  const book = (genre: string | null, trope: string | null) => bookWith({ genre, trope });
  const names = Array.from({ length: 14 }, (_, index) => `Trope ${index + 1}`);
  const tropes = [...names.map((name) => ({ name, genres: ["Romance", "Fantasy"] })), { name: "Heist", genres: ["Crime", "Fantasy"] }];

  it("fit only a book showing both the card's genre and the trope", () => {
    const card = { kind: "TROPES", genre: "Romance" } as const;
    expect(fits(card, "Found Family", book("Romance", "Found Family"))).toBe(true);
    expect(fits(card, "Found Family", book("Fantasy", "Found Family"))).toBe(false);
    expect(fits(card, "Found Family", book("Romance", "First Love"))).toBe(false);
    expect(fits(card, "Found Family", book(null, null))).toBe(false);
  });

  it("are offered for genres with at least 12", () => {
    const none = (name: string) => ({ name, covered: 0, tropes: 12 });
    expect(tropeGenres(tropes, [])).toEqual([none("Fantasy"), none("Romance")]);
    expect(tropeGenres(tropes.slice(0, 12), [])).toEqual([none("Fantasy"), none("Romance")]);
    expect(tropeGenres(tropes.slice(0, 11), [])).toEqual([]);
  });

  it("say how many of a card's would have a book, the most first", () => {
    const books = [book("Romance", "Trope 1"), book("Romance", "Trope 1"), book("Romance", "Trope 2"), book("Romance", "Heist"), book("Fantasy", "Heist")];
    expect(tropeGenres(tropes, books)).toEqual([{ name: "Romance", covered: 2, tropes: 12 }, { name: "Fantasy", covered: 1, tropes: 12 }]);
    // More than fit on the card.
    expect(tropeGenres(tropes, names.map((name) => book("Romance", name)))[0]).toEqual({ name: "Romance", covered: 12, tropes: 12 });
  });

  it("are the genre's most common in the books given, then others by chance", () => {
    const books = [book("Romance", "Trope 14"), book("Romance", "Trope 13"), book("Romance", "Trope 14"), book("Fantasy", "Trope 12"), book("Fantasy", "Trope 12"), book("Romance", null)];
    const picked = cardTropes("Romance", tropes, books, () => 0);
    expect(picked).toEqual(["Trope 14", "Trope 13", ...names.slice(0, 10)]);
    expect(cardTropes("Romance", tropes, books, (below) => below - 1).slice(0, 3)).toEqual(["Trope 14", "Trope 13", "Trope 12"]);
    expect(cardTropes("Romance", tropes, books, (below) => below - 1)).not.toContain("Trope 1");
    expect(cardTropes("Fantasy", tropes, [], () => 0)).toHaveLength(12);
  });
});

describe("the authors", () => {
  it("fit any book of theirs, however the name is written", () => {
    const card = { kind: "AUTHORS", genre: "" } as const;
    expect(fits(card, "José Saramago", bookWith({ authors: ["SARAMAGO, Jose"] }))).toBe(true);
    expect(fits(card, "Neil Gaiman", bookWith({ authors: ["Terry Pratchett", "Neil Gaiman"] }))).toBe(true);
    expect(fits(card, "Neil Gaiman", bookWith({ authors: ["Neil Gaimann"] }))).toBe(false);
    expect(fits(card, "Neil Gaiman", bookWith())).toBe(false);
  });

  it("are new when the reader knows none of their books, each once", () => {
    const waiting = ["José Saramago", "Saramago, Jose", "Ann Leckie", "Unknown", "", "x".repeat(81), "Neil Gaiman"];
    expect(newAuthors(waiting, ["ann leckie"])).toEqual(["José Saramago", "Neil Gaiman"]);
  });

  it("make a card only when whole, each once, and all of those to draw from", () => {
    const from = Array.from({ length: 12 }, (_, index) => `Author ${index}`);
    const card = from.slice(0, AUTHORS_PER_CARD);
    expect(isDrawnCard(card, AUTHORS_PER_CARD, from)).toBe(true);
    expect(isDrawnCard(card.slice(1), AUTHORS_PER_CARD, from)).toBe(false);
    expect(isDrawnCard([...card.slice(1), card[1]], AUTHORS_PER_CARD, from)).toBe(false);
    expect(isDrawnCard([...card.slice(1), "Someone else"], AUTHORS_PER_CARD, from)).toBe(false);
  });
});

it("the genres fit a book of the genre it shows, and are those of the books, each once", () => {
  const card = { kind: "GENRES", genre: "" } as const;
  expect(fits(card, "Horror", bookWith({ genre: "Horror" }))).toBe(true);
  expect(fits(card, "Horror", bookWith({ genre: "Romance" }))).toBe(false);
  expect(fits(card, "Horror", bookWith())).toBe(false);
  expect(genresOf([bookWith({ genre: "Horror" }), bookWith(), bookWith({ genre: "War" }), bookWith({ genre: "Horror" })])).toEqual(["Horror", "War"]);
  expect(genresOf([bookWith({ genre: "How-To" }), bookWith({ genre: "Nonfiction" }), bookWith({ genre: "Textbook" }), bookWith({ genre: "War" })])).toEqual(["War"]);
});
