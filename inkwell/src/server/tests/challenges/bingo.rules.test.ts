import { describe, expect, it } from "vitest";
import { BINGO_PROMPTS, bingoSquares, canStartBingo, dealPrompts, FREE_PLACE, fitsPrompt, isBingoCard, PROMPTS } from "@/server/challenges/bingo.rules";
import genres from "../../../../assets/lists/genres";
import type { ChallengeBook } from "@/types/challenges.type";
import { IN_ENGLISH } from "@/server/challenges/portuguese-tags.rules";
import { bookWith } from "./book-with";

describe("the list of prompts", () => {
  it("has each once, short enough for a square", () => {
    const asks = PROMPTS.map((prompt) => prompt.asks);
    expect(new Set(asks).size).toBe(asks.length);
    // Four cards a year, with none on two of them.
    expect(asks.length).toBeGreaterThanOrEqual(BINGO_PROMPTS * 4);
    for (const one of asks) {
      expect(one.length).toBeLessThanOrEqual(60);
      for (const word of one.split(" ")) expect(word.length).toBeLessThanOrEqual(9);
    }
  });

  it("fits nothing to a book it knows nothing of, except what any unread one could be", () => {
    expect(PROMPTS.filter(({ fits }) => fits(bookWith())).map(({ asks }) => asks)).toEqual(["Read in a week", "Read in three days"]);
  });

  it("asks only for genres there are", () => {
    const found = genres.flatMap(({ name }) => PROMPTS.filter(({ fits }) => fits(bookWith({ genre: name, read: { days: null } }))).map(({ asks }) => asks));
    expect(found).toEqual(expect.arrayContaining(["A romance", "A mystery", "A fantasy", "A thriller", "A classic", "Science fiction", "Young adult", "A true story", "A scary story", "Set in the past", "Food", "War", "An adventure", "Short stories"]));
  });
});

describe("fitsPrompt", () => {
  it.each<[string, Partial<ChallengeBook>, boolean]>([
    ["A romance", { genre: "Romance" }, true],
    ["A romance", { genre: "Fantasy", tags: ["romance"] }, false],
    ["A true story", { genre: "Biography" }, true],
    ["A true story", { genre: "Romance", tags: ["Memoir"] }, true],
    ["A true story", { tags: ["reality tv"] }, false],
    ["Set in a small town", { tags: ["Small  Town"] }, true],
    ["Set in a small town", { tags: ["big city"] }, false],
    ["A long book", { length: "LONG" }, true],
    ["A long book", { length: "MEDIUM" }, false],
    ["A short book", { length: "NOVELLA" }, true],
    ["An audiobook", { formats: ["EBOOK", "AUDIO"] }, true],
    ["A printed book", { formats: ["EBOOK"] }, false],
    ["More than one format", { formats: ["EBOOK", "AUDIO"] }, true],
    ["More than one format", { formats: ["EBOOK"] }, false],
    ["One-word title", { title: "Circe" }, true],
    ["One-word title", { title: "Cut: A Dark Dystopia (The 1/2986 Series Book 1)" }, true],
    ["One-word title", { title: "The Martian" }, false],
    ["A long title", { title: "The Seven Husbands of Evelyn Hugo" }, true],
    ["A long title", { title: "Thicker than Water: A Sapphic Vampire Mafia Romance" }, false],
    ["A number in the title", { title: "The Seven Husbands of Evelyn Hugo" }, true],
    ["A number in the title", { title: "Fahrenheit 451" }, true],
    ["A number in the title", { title: "Behind the Mask (Cedar Falls Book 2)" }, false],
    ["A number in the title", { title: "Someone Like You" }, false],
    ["A color in the title", { title: "Red, White & Royal Blue" }, true],
    ["A color in the title", { title: "Redemption" }, false],
    ["Two authors", { authors: ["One", "Two"] }, true],
    ["Two authors", { authors: ["One"] }, false],
    ["Read in a week", { read: { days: 7 } }, true],
    ["Read in a week", { read: { days: 8 } }, false],
    ["Read in a week", { read: { days: null } }, false],
    ["A year on your TBR", { daysOwned: 365 }, true],
    ["A year on your TBR", { daysOwned: 364 }, false],
    ["A reread", { isReread: true }, true],
    ["Fake dating", { trope: "Fake Relationship" }, true],
    ["Fake dating", { trope: "Fated Mates", tags: ["fake dating"] }, true],
    ["Fake dating", { trope: "Fated Mates" }, false],
    ["Starts with “The”", { title: "The Martian" }, true],
    ["Starts with “The”", { title: "Theo of Golden" }, false],
    ["Love in the title", { title: "The Love Hypothesis" }, true],
    ["Death in the title", { title: "A Deadly Education" }, true],
    ["Night in the title", { title: "Verity (Night Edition)" }, false],
    ["Read in three days", { read: { days: 4 } }, false],
    ["Read right away", { daysOwned: 30 }, true],
    ["Read right away", { daysOwned: 31 }, false],
    // A Portuguese book fits what its English edition would (F31).
    ["A number in the title", { title: "Os Sete Maridos de Evelyn Hugo" }, true],
    ["Starts with “The”", { title: "O Alquimista" }, true],
    ["A holiday story", { tags: ["Natal"] }, true],
    ["Magic", { tags: ["bruxas"] }, true],
    ["Magic", { tags: ["Realismo  Mágico"] }, true],
    ["Dragons", { tags: ["dragões"] }, true],
    ["Set in summer", { tags: ["natal"] }, false],
    ["Taken off the list", { genre: "Romance" }, false],
  ])("%s, for %o: %s", (asks, known, expected) => expect(fitsPrompt(asks, bookWith(known))).toBe(expected));
});

const TAGS = ["small town", "winter", "summer", "england", "sea", "holiday", "humor", "cozy mystery", "sleuth", "serial killer", "secrets", "twist", "magic", "vampires", "fairy tale", "gods", "royalty", "dystopian", "coming of age", "family", "friendship", "sports", "workplace", "second chance", "slow burn", "lgbtq", "dogs", "rivals", "fake dating", "forbidden love", "fated mates", "opposites attract", "roommates", "arranged marriage", "love triangle", "first love", "found family", "chosen one", "quest", "adventure", "dragons", "fae", "time travel", "aliens", "rebellion", "war", "survival", "spy", "fbi", "murder", "kidnapping", "revenge", "high school", "college", "single dad", "age gap", "billionaire", "new york", "paris", "scotland", "autumn", "cowboy", "library", "celebrity", "anthology", "brazil", "sequel", "book one"];

it("puts each Portuguese tag into one that a prompt asks for", () => {
  const unused = Object.values(IN_ENGLISH).filter((tag) => !PROMPTS.some((prompt) => prompt.fits(bookWith({ tags: [tag] })) && !prompt.fits(bookWith({}))));
  expect(unused).toEqual([]);
  // Written as they're looked up.
  expect(Object.keys(IN_ENGLISH).filter((tag) => tag !== tag.normalize("NFKD").replaceAll(/\p{M}/gu, "").toLowerCase())).toEqual([]);
});

describe("dealing a card", () => {
  const random = (below: number) => Math.floor(Math.random() * below);
  const fillable = (tbr: ChallengeBook[], card: string[]) => card.filter((asks) => tbr.some((book) => fitsPrompt(asks, book))).length;
  // One book for each genre and tag prompt there is, more than enough.
  const everything = [
    ...["Romance", "Mystery", "Fantasy", "Thriller", "Classics", "Science Fiction", "Young Adult", "Nonfiction", "Horror"].map((genre) => bookWith({ genre })),
    bookWith({ tags: ["small town", "winter", "summer", "london", "beach", "christmas", "humor", "cozy mystery", "detective", "magic"] }),
  ];

  // A book for each prompt, and as few others as can be.
  const everyPrompt = () => [
    ...["Romance", "Mystery", "Fantasy", "Thriller", "Classics", "Science Fiction", "Young Adult", "Nonfiction", "Horror", "Historical Fiction", "Food"].map((genre) => bookWith({ genre })),
    ...TAGS.map((tag) => bookWith({ tags: [tag] })),
    ...[{ length: "LONG" as const }, { length: "SHORT" as const }, { formats: ["AUDIO" as const] }, { formats: ["PHYSICAL" as const] }, { formats: ["EBOOK" as const, "PHYSICAL" as const] }, { title: "Circe" }, { title: "Where the Crawdads Sing at Night" }, { title: "Fahrenheit 451" }, { title: "Red Rising" }, { title: "The Martian" }, { title: "Love, Theoretically" }, { title: "Dead Wake" }, { title: "Night Watch" }, { formats: ["EBOOK" as const] }, { authors: ["One", "Two"] }, { daysOwned: 400 }, { daysOwned: 1 }, { isReread: true }].map(bookWith),
  ];

  it("has 24 prompts, each once: 18 the TBR can fill and 6 it can't", () => {
    for (let time = 0; time < 50; time++) {
      const card = dealPrompts(everything, random);
      expect(isBingoCard(card)).toBe(true);
      expect(fillable(everything, card)).toBe(18);
    }
  });

  it("takes the hard ones from those the fewest books fit, when the TBR fits them all", () => {
    // Nothing is left that no book fits: 12 have one book, and the rest two.
    const rare = new Set(PROMPTS.slice(0, 12).map(({ asks }) => asks));
    const known = (asks: string) => PROMPTS.find((prompt) => prompt.asks === asks);
    const tbr = everyPrompt();
    const twice = tbr.filter((book) => ![...rare].some((asks) => known(asks)?.fits(book)));
    for (let time = 0; time < 50; time++) {
      const card = dealPrompts([...tbr, ...twice, ...twice], random);
      expect(isBingoCard(card)).toBe(true);
      expect(card.filter((asks) => rare.has(asks))).toHaveLength(6);
    }
  });

  it("is still whole when the TBR can fill few prompts, or all of them", () => {
    expect(isBingoCard(dealPrompts([], random))).toBe(true);
    const romance = [bookWith({ genre: "Romance" })];
    const card = dealPrompts(romance, random);
    expect(isBingoCard(card)).toBe(true);
    expect(fillable(romance, card)).toBe(3);
    expect(PROMPTS.every(({ fits }) => everyPrompt().some(fits))).toBe(true);
    expect(isBingoCard(dealPrompts(everyPrompt(), random))).toBe(true);
  });

  it("leaves the middle square free", () => {
    const places = bingoSquares(PROMPTS.slice(0, BINGO_PROMPTS).map(({ asks }) => asks)).map(({ place }) => place);
    expect(places).toHaveLength(24);
    expect([places[0], places.at(-1), places.includes(FREE_PLACE)]).toEqual([1, 25, false]);
  });
});

describe("another card in the year", () => {
  const asksFrom = (start: number, count = 24) => PROMPTS.slice(start, start + count).map(({ asks }) => asks);
  const bingo = (asks: string[], filled = asks.length) => ({
    kind: "BINGO" as const,
    squares: bingoSquares(asks).map((square, index) => ({ ...square, read: index < filled ? { id: "r", bookId: "b", title: "Dune", coverUrl: null } : null })),
  });

  it("can start with none, or once all are full", () => {
    const alphabet = { kind: "ALPHABET" as const, squares: [{ place: 1, asks: "A", read: null }] };
    expect(canStartBingo([alphabet])).toBe(true);
    expect(canStartBingo([alphabet, bingo(asksFrom(0), 23)])).toBe(false);
    expect(canStartBingo([alphabet, bingo(asksFrom(0))])).toBe(true);
    expect(canStartBingo([bingo(asksFrom(0)), bingo(asksFrom(24), 5)])).toBe(false);
  });

  it("stops at four, when the prompts run out", () => {
    const three = [0, 24, 48].map((start) => bingo(asksFrom(start)));
    expect(canStartBingo(three)).toBe(true);
    expect(canStartBingo([...three, bingo(asksFrom(72))])).toBe(false);
  });

  it("is whole and repeats nothing, up to the fourth", () => {
    const used: string[] = [];
    for (let time = 0; time < 4; time++) {
      const card = dealPrompts([bookWith({ genre: "Romance" })], (below) => Math.floor(Math.random() * below), used);
      expect(isBingoCard(card)).toBe(true);
      used.push(...card);
    }
    expect(new Set(used).size).toBe(96);
  });
});
