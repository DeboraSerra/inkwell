import { describe, expect, it } from "vitest";
import { cardTropes, fillSquares, fits, newSquares, pickSome, titleLetter, tropeGenres } from "@/server/challenges/challenge.rules";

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
    book: { title, genre: null, trope: null },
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

describe("pickSome", () => {
  it("picks by chance, each once, and no more than there are", () => {
    expect(pickSome(["a", "b", "c", "d"], 3, (below) => below - 1)).toEqual(["d", "c", "b"]);
    expect(pickSome(["a", "b"], 5, () => 0)).toEqual(["a", "b"]);
    expect(pickSome([], 5, () => 0)).toEqual([]);
  });
});

describe("the tropes", () => {
  const book = (genre: string | null, trope: string | null) => ({ title: "A book", genre, trope });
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
