import { describe, expect, it, vi } from "vitest";
import genres from "../../../../assets/lists/genres";
import tropes from "../../../../assets/lists/tropes";
import { countMatches, dieFor, MOODS, pickAny, pickByAnswers, questionsFor, rollDie, traitsOf } from "@/server/librarian/librarian.rules";
import type { LibrarianAnswers, TbrBook } from "@/types/librarian.type";

const first = () => 0;
const last = (count: number) => count - 1;

describe("pickAny", () => {
  it("picks among the books not picked yet", () => {
    const chance = vi.fn(last);
    expect(pickAny(["a", "b", "c", "d"], ["d", "b"], chance)).toEqual({ id: "c", startedOver: false });
    expect(chance).toHaveBeenCalledWith(2);
  });

  it("can reach every book", () => {
    const ids = ["a", "b", "c"];
    expect([0, 1, 2].map((index) => pickAny(ids, [], () => index)?.id)).toEqual(ids);
  });

  it("picks the favored ones first, then the others, and starts over the same way", () => {
    const ids = ["a", "b", "c", "d"];
    const favored = new Set(["b", "d", "gone"]);
    expect([0, 1].map((index) => pickAny(ids, [], () => index, favored)?.id)).toEqual(["b", "d"]);
    expect(pickAny(ids, ["b"], first, favored)?.id).toBe("d");
    expect(pickAny(ids, ["b", "d"], last, favored)).toEqual({ id: "c", startedOver: false });
    expect(pickAny(ids, ["b", "d", "a", "c"], first, favored)).toEqual({ id: "b", startedOver: true });
    expect(pickAny(["a", "b"], ["a", "b"], first, favored)).toEqual({ id: "a", startedOver: true });
  });

  it("starts over once they all were, without repeating the last one", () => {
    expect(pickAny(["a", "b", "c"], ["b", "c", "a"], first)).toEqual({ id: "b", startedOver: true });
    expect(pickAny(["a", "b", "c"], ["b", "a", "c"], last)).toEqual({ id: "b", startedOver: true });
  });

  it("repeats the only book there is", () => {
    expect(pickAny(["a"], ["a"], first)).toEqual({ id: "a", startedOver: true });
  });

  it("ignores books that left the TBR", () => {
    expect(pickAny(["a"], ["gone"], first)).toEqual({ id: "a", startedOver: false });
  });

  it("picks nothing from an empty TBR", () => {
    expect(pickAny([], [], first)).toBeNull();
    expect(pickAny([], ["gone"], first)).toBeNull();
  });
});

const book = (id: string, fields: Partial<TbrBook> = {}): TbrBook => ({
  id,
  title: `Title ${id}`,
  authors: [`Author ${id}`],
  genre: null,
  trope: null,
  tags: [],
  lengthCategory: null,
  formats: ["EBOOK"],
  ...fields,
});

describe("MOODS", () => {
  it("only uses curated genres and tropes, and tags as they're compared", () => {
    const names = (list: { name: string }[]) => list.map(({ name }) => name);
    for (const mood of Object.values(MOODS)) {
      expect(names(genres)).toEqual(expect.arrayContaining(mood.genres));
      expect(names(tropes)).toEqual(expect.arrayContaining(mood.tropes));
      for (const tag of mood.tags) expect(tag).toMatch(/^[a-z ]+$/);
    }
  });
});

describe("pickByAnswers", () => {
  const meets = (fields: Partial<TbrBook>, answers: LibrarianAnswers) =>
    pickByAnswers([book("a", fields)], answers, [], first)?.missed.length === 0;

  it("finds a mood in the genre, the trope or whole words of the tags", () => {
    expect(meets({ genre: "Fantasy" }, { mood: "MAGICAL" })).toBe(true);
    expect(meets({ trope: "The Small Town" }, { mood: "COZY" })).toBe(true);
    expect(meets({ tags: ["Small-Town Romance"] }, { mood: "COZY" })).toBe(true);
    expect(meets({ tags: ["dark romance"] }, { mood: "DARK" })).toBe(true);
    expect(meets({ tags: ["darkness"] }, { mood: "DARK" })).toBe(false);
    expect(meets({}, { mood: "FUNNY" })).toBe(false);
  });

  it("goes by the length category, and a book without one never matches", () => {
    expect(meets({ lengthCategory: "NOVELLA" }, { length: "FAST" })).toBe(true);
    expect(meets({ lengthCategory: "SHORT" }, { length: "FAST" })).toBe(true);
    expect(meets({ lengthCategory: "MEDIUM" }, { length: "LONG" })).toBe(false);
    expect(meets({}, { length: "FAST" })).toBe(false);
  });

  it("matches the genre, the trope and any format owned", () => {
    expect(meets({ genre: "Romance" }, { genre: "Romance" })).toBe(true);
    expect(meets({ trope: "First Love" }, { trope: "The Quest" })).toBe(false);
    expect(meets({ formats: ["EBOOK", "AUDIO"] }, { format: "AUDIO" })).toBe(true);
    expect(meets({}, { format: "PHYSICAL" })).toBe(false);
  });

  it.each([
    [{ tags: ["Series"] }, "SERIES"],
    [{ tags: ["sequel"] }, "SERIES"],
    [{ title: "Finding Christmas (A Winterberry Hollow Christmas Book 1)" }, "SERIES"],
    [{ title: "Rock Happy, #2" }, "SERIES"],
    [{ title: "4_-_Breaking_Dawn_-_Stephenie_Meyer" }, "SERIES"],
    [{ title: "Bridgertons 8 - On The Way To The Wedding" }, "SERIES"],
    [{ title: "House of Night - 3 Chosen" }, "SERIES"],
    [{ title: "Click Clack Boom: A Blackjack Harrigan File No. 1" }, "SERIES"],
    [{ title: "Série Mortal" }, "SERIES"],
    [{ title: "The Irish End Games, Books 1-3" }, "SERIES"],
    [{ title: "Notebook 3" }, "STANDALONE"],
    [{ title: "The Book Thief" }, "STANDALONE"],
    [{ tags: ["family saga"] }, "STANDALONE"],
    [{ title: "Book 2", tags: ["standalone"] }, "STANDALONE"],
  ] as const)("tells a series from a standalone (%#)", (fields, series) => {
    expect(meets({ ...fields, tags: "tags" in fields ? [...fields.tags] : [] }, { series })).toBe(true);
  });

  it("doesn't guess when the author has other books there, or is unknown", () => {
    const series = (books: TbrBook[]) => traitsOf(books).map((traits) => traits.series);
    const by = (id: string, authors: string[], fields = {}) => book(id, { authors, ...fields });
    expect(series([by("a", ["Sarah J. Maas"]), by("b", ["Maas, Sarah J"]), by("c", ["Bram Stoker"])])).toEqual([[], [], ["STANDALONE"]]);
    expect(series([by("a", ["Unknown"]), by("b", [])])).toEqual([[], []]);
    expect(series([by("a", ["Jae"], { tags: ["standalone"] }), by("b", ["Jae"], { tags: ["series"] })])).toEqual([
      ["STANDALONE"],
      ["SERIES"],
    ]);
  });

  it("doesn't call a book romantic for the tag alone", () => {
    expect(meets({ genre: "Thriller", tags: ["romance"] }, { mood: "ROMANTIC" })).toBe(false);
    expect(meets({ genre: "Romance" }, { mood: "ROMANTIC" })).toBe(true);
  });

  const shelf = [
    book("none"),
    book("genre", { genre: "Romance" }),
    book("both", { genre: "Romance", lengthCategory: "LONG" }),
    book("both-2", { genre: "Romance", lengthCategory: "LONG" }),
  ];
  const answers: LibrarianAnswers = { genre: "Romance", length: "LONG" };

  it("picks at random among the books meeting every answer, and only those", () => {
    const chance = vi.fn(last);
    expect(pickByAnswers(shelf, answers, [], chance)).toEqual({ id: "both-2", startedOver: false, missed: [] });
    expect(chance).toHaveBeenCalledWith(2);
    expect(pickByAnswers(shelf, answers, ["both", "both-2"], first)).toEqual({ id: "both", startedOver: true, missed: [] });
    expect(pickByAnswers(shelf, {}, ["none"], first)).toEqual({ id: "genre", startedOver: false, missed: [] });
    expect(pickByAnswers([], answers, [], first)).toBeNull();
    // A favored book comes first only among those that meet the answers.
    expect(pickByAnswers(shelf, answers, [], first, new Set(["none", "both-2"]))?.id).toBe("both-2");
    expect(pickByAnswers(shelf, answers, [], first, new Set(["none"]))?.id).toBe("both");
  });

  it("gives the closest when none does, the format, mood and series outweighing the rest", () => {
    expect(pickByAnswers(shelf.slice(0, 2), answers, [], first)).toEqual({ id: "genre", startedOver: false, missed: ["length"] });
    const rest = { genre: "Romance", trope: "First Love", lengthCategory: "LONG" } as const;
    const books = [
      book("rest", { ...rest, tags: ["series"] }),
      book("funny", { tags: ["humor", "series"] }),
      book("alone"),
      book("audio", { formats: ["AUDIO"], tags: ["series"] }),
    ];
    const given: LibrarianAnswers = { genre: "Romance", trope: "First Love", length: "LONG" };
    expect(pickByAnswers(books, { ...given, mood: "FUNNY" }, [], first)?.id).toBe("funny");
    expect(pickByAnswers(books, { ...given, series: "STANDALONE" }, [], first)?.id).toBe("alone");
    expect(pickByAnswers(books, { ...given, format: "AUDIO" }, [], first)?.id).toBe("audio");
  });
});

describe("the questions", () => {
  const shelf = traitsOf([
    book("a", { genre: "Fantasy", trope: "The Quest", lengthCategory: "LONG" }),
    book("b", { genre: "Romance", trope: "First Love", lengthCategory: "SHORT", title: "Book 2" }),
    book("c", { genre: "Romance", trope: "Love Triangle" }),
    book("d", { genre: "Mystery", formats: ["EBOOK", "AUDIO"] }),
  ]);
  const options = (answers: LibrarianAnswers) =>
    Object.fromEntries(questionsFor(shelf, answers).map((question) => [question.id, question.options]));

  it("asks the format, mood and series first, and offers only what the books have", () => {
    expect(questionsFor(shelf, {})).toEqual([
      { id: "format", options: ["EBOOK", "AUDIO"], left: 4 },
      { id: "mood", options: ["ROMANTIC", "MAGICAL"], left: 4 },
      { id: "series", options: ["SERIES", "STANDALONE"], left: 4 },
      { id: "genre", options: ["Romance", "Fantasy", "Mystery"], left: 4 },
      { id: "trope", options: ["First Love", "Love Triangle", "The Quest"], left: 4 },
      { id: "length", options: ["FAST", "LONG"], left: 4 },
    ]);
  });

  it("offers later only what the earlier answers leave", () => {
    expect(options({ genre: "Romance" })).toMatchObject({ trope: ["First Love", "Love Triangle"], length: ["FAST"] });
    // An answer doesn't take away the other choices of its own question.
    expect(options({ genre: "Romance" }).genre).toHaveLength(3);
  });

  it("leaves out a question no answer could narrow", () => {
    expect(questionsFor(shelf, { genre: "Mystery" }).map(({ id }) => id)).toEqual(["format", "mood", "series", "genre"]);
    expect(questionsFor([], {})).toEqual([]);
    expect(questionsFor(shelf.slice(0, 1), {})).toEqual([]);
  });

  it("always leaves a book meeting every answer", () => {
    const names = ["Romance", "Fantasy", "Mystery", null];
    const books = Array.from({ length: 40 }, (_, i) =>
      book(`${i}`, {
        genre: names[i % 4],
        trope: ["First Love", "The Quest", null][i % 3],
        tags: [["cozy"], ["humor", "series"], ["dark"], []][(i >> 2) % 4],
        lengthCategory: (["SHORT", "MEDIUM", "LONG"] as const)[i % 3],
        formats: i % 5 ? ["EBOOK"] : ["AUDIO"],
      }),
    );
    const traits = traitsOf(books);
    const walk = (answers: LibrarianAnswers, step: number) => {
      const question = questionsFor(traits, answers)[step];
      // Each answer offered leaves a match.
      expect(countMatches(traits, answers)).toBeGreaterThan(0);
      if (!question) expect(pickByAnswers(books, answers, [], first)?.missed).toEqual([]);
      else for (const option of question.options) walk({ ...answers, [question.id]: option }, step + 1);
    };
    walk({}, 0);
  });
});

describe("dieFor", () => {
  it.each([
    [2, 4],
    [4, 4],
    [5, 6],
    [8, 8],
    [9, 10],
    [11, 12],
    [13, 20],
    [20, 20],
  ])("gives %i books a die with %i sides", (count, sides) => {
    expect(dieFor(count)).toBe(sides);
  });
});

describe("rollDie", () => {
  // Lands on these numbers in turn.
  const landing = (...numbers: number[]) => vi.fn(() => (numbers.shift() ?? 1) - 1);

  it("stops at the first number with a book", () => {
    const chance = landing(5);
    expect(rollDie(6, 6, chance)).toEqual([5]);
    expect(chance).toHaveBeenCalledWith(6);
    expect(rollDie(6, 3, landing(3))).toEqual([3]);
  });

  it("rolls again on an empty number", () => {
    expect(rollDie(6, 3, landing(4, 2))).toEqual([4, 2]);
  });

  it("lands on a book after two empty numbers, however many are empty", () => {
    const chance = landing(20, 3, 2);
    expect(rollDie(20, 2, chance)).toEqual([20, 3, 2]);
    expect(chance.mock.calls).toEqual([[20], [20], [2]]);
  });
});
