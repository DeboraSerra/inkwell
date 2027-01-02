import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type BookFormat, BingoShape } from "@/generated/prisma/enums";
import * as model from "@/server/challenges/challenge.model";
import { changeLook, changeSquareBook, dealAuthors, dealBingo, dealGenres, getChallenges, getFittingSquares, getOpenChallenges, getStartedCards, getTropeGenres, hasSquaresToFill, listSquareChoices, removeChallenge, startChallenge, startCustom, suggestBooks } from "@/server/challenges/challenge.service";
import { bingoSquares, PROMPTS } from "@/server/challenges/bingo.rules";
import type { SquareChange } from "@/types/challenges.type";
import { NotFoundError, ValidationError } from "@/server/errors";
import { ClosedYearError } from "@/server/notebook/notebook.rules";
import { listTopics } from "@/server/books/book.service";
import { getJournalYears } from "@/server/stats/stats.service";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/db", () => ({ transaction: (fn: (tx: unknown) => unknown) => fn("tx") }));
vi.mock("@/server/challenges/challenge.model");
vi.mock("@/server/stats/stats.service");
vi.mock("@/server/books/book.service");

const topic = (name: string) => ({ source: "AI" as const, createdAt: new Date("2026-01-01"), name });
const own = { genreEdited: false, genre: null as { name: string } | null, tropeEdited: false, trope: null as { name: string } | null, tagsEdited: false, tags: [] as string[], authors: [] as string[], formats: [], acquiredAt: null, acquiredAtPrecision: "DAY" as const, readThroughs: [] };
const catalog = (genre?: string, trope?: string) => ({
  genres: genre ? [{ ...topic(genre), genre: { name: genre } }] : [],
  tropes: trope ? [{ ...topic(trope), trope: { name: trope } }] : [],
  tags: [] as string[],
  lengthCategory: null,
});
const read = (id: string, title: string, genre?: string, trope?: string) => ({
  id,
  startedAt: null,
  startedAtPrecision: "DAY" as const,
  endedAt: new Date("2026-05-01"),
  endedAtPrecision: "DAY" as const,
  review: null as { formatsRead: BookFormat[] } | null,
  userBook: { id: `book-${id}`, coverUrl: null as string | null, ...own, book: { title, authors: [] as string[], coverUrl: "https://covers.test/catalog", ...catalog(genre, trope) } },
});
const square = (place: number, asks: string, change: Partial<SquareChange> = {}) => ({ place, asks, readId: null, keptEmpty: false, passedOver: [], ...change });
const alphabet = { id: "c1", year: 2026, kind: "ALPHABET" as const, look: "TITLES" as const, genre: "", name: null, format: null, number: 1, shape: null, squares: [square(3, "C"), square(4, "D"), square(5, "E")] };

afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.setSystemTime("2026-06-15");
  vi.mocked(getJournalYears).mockResolvedValue([2025, 2026]);
  vi.mocked(model.listChallenges).mockResolvedValue([alphabet]);
  vi.mocked(model.listStarted).mockResolvedValue([]);
  vi.mocked(model.findChallenge).mockResolvedValue(alphabet);
  vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dune"), read("r2", "Dracula"), read("r3", "Emma")]);
});

it("fills a year's challenges with its finished reads, and counts them", async () => {
  const [challenge] = await getChallenges("user-1", 2026);
  expect(challenge.filled).toBe(2);
  expect(challenge.squares.map((one) => one.read?.title)).toEqual([undefined, "Dune", "Emma"]);
  expect(model.listFinishedReads).toHaveBeenCalledWith("user-1", new Date("2026-01-01"), new Date("2026-12-31"));
});

it("shows the reader's own cover before the catalog's", async () => {
  const emma = read("r3", "Emma");
  emma.userBook.coverUrl = "https://covers.test/own";
  vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dune"), emma]);
  const [{ look, squares }] = await getChallenges("user-1", 2026);
  expect(look).toBe("TITLES");
  expect(squares.map((one) => one.read?.coverUrl)).toEqual([undefined, "https://covers.test/catalog", "https://covers.test/own"]);
});

it("gives the dashboard only those of the kinds shown, and reads nothing when none is", async () => {
  const [challenge] = await getChallenges("user-1", 2026);
  const [open] = await getOpenChallenges("user-1", 2026, [challenge.kind]);
  expect(open).toMatchObject({ id: challenge.id, filled: challenge.filled, total: challenge.squares.length });
  await expect(getOpenChallenges("user-1", 2026, ["CUSTOM"])).resolves.toEqual([]);
  vi.mocked(model.listChallenges).mockClear();
  await expect(getOpenChallenges("user-1", 2026, [])).resolves.toEqual([]);
  expect(model.listChallenges).not.toHaveBeenCalled();
});

it("finds the TBR's books for this year's empty squares", async () => {
  const waiting = (title: string) => ({ id: title, coverUrl: null, ...own, book: { title, authors: [], coverUrl: null, ...catalog() } });
  vi.mocked(model.listTbrBooks).mockResolvedValue([waiting("Circe"), waiting("Dune"), waiting("Ulysses")]);
  expect([...(await getFittingSquares("user-1"))]).toEqual([["Circe", [{ id: "c1", name: "Alphabet", page: 2, year: 2026, asks: "C" }]]]);
  expect(model.listChallenges).toHaveBeenCalledWith("user-1", 2026);
  expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
  await expect(hasSquaresToFill("user-1")).resolves.toBe(true);
  vi.mocked(model.listChallenges).mockResolvedValue([]);
  await expect(hasSquaresToFill("user-1")).resolves.toBe(false);
});

describe("suggestBooks", () => {
  const tbr = (...titles: string[]) => titles.map((title) => ({ id: title, coverUrl: null as string | null, ...own, book: { title, authors: ["Catalog"], coverUrl: "https://covers.test/catalog", ...catalog() } }));

  it("gives up to five of the TBR that fit, each once", async () => {
    const fitting = ["Dune", "The Dutch House", "Daisy Jones", "Dracula", "Deacon King Kong", "Dark Matter"];
    vi.mocked(model.listTbrBooks).mockResolvedValue(tbr("Emma", ...fitting));
    const titles = (await suggestBooks("user-1", "c1", 4)).map(({ title }) => title);
    expect(new Set(titles).size).toBe(5);
    expect(fitting).toEqual(expect.arrayContaining(titles));
    expect(await suggestBooks("user-1", "c1", 5)).toEqual([{ id: "Emma", title: "Emma", authors: ["Catalog"], coverUrl: "https://covers.test/catalog" }]);
    expect(await suggestBooks("user-1", "c1", 3)).toEqual([]);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
  });

  it("has those owned as physical first, then fills up with the others", async () => {
    const owned = (formats: BookFormat[], ...titles: string[]) => tbr(...titles).map((one) => ({ ...one, formats }));
    const ebooks = owned(["EBOOK"], "Dune", "Daisy Jones", "Dracula", "Dark Matter", "Deacon King Kong");
    const suggested = async (...books: ReturnType<typeof owned>) => {
      vi.mocked(model.listTbrBooks).mockResolvedValue(books);
      return (await suggestBooks("user-1", "c1", 4)).map(({ title }) => title);
    };
    // One that doesn't fit isn't suggested for being physical.
    const some = await suggested(...ebooks, ...owned(["EBOOK", "PHYSICAL"], "Dubliners"), ...owned(["PHYSICAL"], "Daughter", "Emma"));
    expect(some.slice(0, 2).toSorted()).toEqual(["Daughter", "Dubliners"]);
    expect(new Set(some).size).toBe(5);
    expect(ebooks.map(({ id }) => id)).toEqual(expect.arrayContaining(some.slice(2)));
    const many = ["Da", "De", "Di", "Do", "Du", "Dy"];
    const full = await suggested(...ebooks, ...owned(["PHYSICAL"], ...many));
    expect(full).toHaveLength(5);
    expect(many).toEqual(expect.arrayContaining(full));
    expect(await suggested(...ebooks)).toHaveLength(5);
  });

  it("shows the reader's own author and cover first", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([{ ...tbr("Emma")[0], authors: ["Own"], coverUrl: "https://covers.test/own" }]);
    expect(await suggestBooks("user-1", "c1", 5)).toEqual([{ id: "Emma", title: "Emma", authors: ["Own"], coverUrl: "https://covers.test/own" }]);
  });

  it("refuses a square that isn't there", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    await expect(suggestBooks("user-1", "c1", 9)).rejects.toThrow(NotFoundError);
  });
});

it("changes how a challenge looks, and says when it's gone", async () => {
  vi.mocked(model.updateLook).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await changeLook("user-1", "c1", "TITLES");
  expect(model.updateLook).toHaveBeenCalledWith("user-1", "c1", "TITLES");
  await expect(changeLook("user-1", "c1", "COVERS")).rejects.toThrow(NotFoundError);
});

it("removes a challenge, and says when it's gone", async () => {
  vi.mocked(model.deleteChallenge).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  await removeChallenge("user-1", "c1");
  expect(model.deleteChallenge).toHaveBeenCalledWith("user-1", "c1");
  await expect(removeChallenge("user-1", "c1")).rejects.toThrow(NotFoundError);
});

describe("startChallenge", () => {
  it("makes the card with its squares", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c1" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c1", kind: "ALPHABET", genre: "", name: null }]);
    const place = await startChallenge("user-1", 2026, "ALPHABET");
    expect(place).toBe(1);
    const [userId, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect([userId, challenge, squares.length]).toEqual(["user-1", { year: 2026, kind: "ALPHABET", genre: "", number: 1, shape: null }, 26]);
  });

  it("refuses a second of its kind, and a year with no journal", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue(null);
    await expect(startChallenge("user-1", 2026, "ALPHABET")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 1990, "ALPHABET")).rejects.toThrow(NotFoundError);
    expect(model.createChallenge).toHaveBeenCalledTimes(1);
  });
});

describe("the tropes challenge", () => {
  const names = ["Found Family", "First Love", ...Array.from({ length: 11 }, (_, index) => `Trope ${index}`)];
  const card = { id: "c2", year: 2026, kind: "TROPES" as const, look: "COVERS" as const, genre: "Romance", name: null, format: null, number: 1, shape: null, squares: [square(1, "Found Family"), square(2, "First Love")] };
  const waiting = (id: string, genre: string, trope: string) => ({ id, coverUrl: null, ...own, book: { title: id, authors: [], coverUrl: null, ...catalog(genre, trope) } });

  beforeEach(() => {
    vi.mocked(listTopics).mockResolvedValue({ genres: ["Romance", "War"], tropes: names.map((name, index) => ({ name, genres: index ? ["Romance"] : ["Romance", "War"] })) });
    vi.mocked(model.listTbrBooks).mockResolvedValue([waiting("b1", "Romance", "First Love"), waiting("b2", "Fantasy", "Found Family")]);
    vi.mocked(model.listChallenges).mockResolvedValue([card]);
    vi.mocked(model.findChallenge).mockResolvedValue(card);
  });

  it("starts with 12 tropes of its genre, the TBR's first", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c2" });
    vi.mocked(model.listStarted).mockResolvedValue([
      { id: "c1", kind: "ALPHABET", genre: "", name: null },
      { id: "c3", kind: "TROPES", genre: "Fantasy", name: null },
      { id: "c2", kind: "TROPES", genre: "Romance", name: null },
    ]);
    expect(await getTropeGenres("user-1")).toEqual([{ name: "Romance", covered: 1, tropes: 12 }]);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
    expect(await startChallenge("user-1", 2026, "TROPES", "Romance")).toBe(3);
    const [, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect(challenge).toEqual({ year: 2026, kind: "TROPES", genre: "Romance", number: 1, shape: null });
    expect(squares).toHaveLength(12);
    expect(squares[0]).toEqual({ place: 1, asks: "First Love" });
  });

  it("says which cards a year has", async () => {
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c2", kind: "TROPES", genre: "Romance", name: null }]);
    expect(await getStartedCards("user-1", 2026)).toEqual([{ kind: "TROPES", genre: "Romance", name: null }]);
    expect(model.listStarted).toHaveBeenCalledWith("user-1", 2026);
  });

  it("refuses no genre, one with too few tropes, and a genre for the alphabet", async () => {
    await expect(startChallenge("user-1", 2026, "TROPES")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "TROPES", "War")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "ALPHABET", "Romance")).rejects.toThrow(ValidationError);
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  it("fills by the genre and trope the reader sees, their own once edited", async () => {
    const edited = read("r2", "Edited", "Romance", "Trope 1");
    Object.assign(edited.userBook, { tropeEdited: true, trope: { name: "First Love" } });
    const removed = read("r3", "Removed", "Romance", "Found Family");
    removed.userBook.tropeEdited = true;
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Plain"), read("r4", "Fantasy", "Fantasy", "Found Family"), removed, edited]);
    const [{ genre, squares, filled }] = await getChallenges("user-1", 2026);
    expect([genre, filled]).toEqual(["Romance", 1]);
    expect(squares.map((one) => one.read?.title)).toEqual([undefined, "Edited"]);
  });

  it("suggests only books of its genre with the trope", async () => {
    expect((await suggestBooks("user-1", "c2", 2)).map(({ id }) => id)).toEqual(["b1"]);
    expect(await suggestBooks("user-1", "c2", 1)).toEqual([]);
  });
});

describe("the bingo", () => {
  it("goes by the format read, and by those owned until it's known", async () => {
    vi.mocked(model.listChallenges).mockResolvedValue([card("b1", 1, [{ place: 0, asks: "An ebook" }, { place: 1, asks: "More than one format" }])]);
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    const filled = async (formatsRead: BookFormat[]) => {
      const one = read("r1", "Emma");
      vi.mocked(model.listFinishedReads).mockResolvedValue([{ ...one, review: { formatsRead }, userBook: { ...one.userBook, formats: ["EBOOK", "AUDIO"] as never } }]);
      return (await getChallenges("user-1", 2026))[0].squares.filter((place) => place.read).length;
    };
    expect(await filled([])).toBeGreaterThan(0);
    expect(await filled(["AUDIO"])).toBe(0);
  });

  const [prompts, others] = [PROMPTS.slice(0, 24), PROMPTS.slice(24, 48)].map((some) => some.map(({ asks }) => asks));
  const card = (id: string, number: number, squares: { place: number; asks: string }[]) => ({ id, year: 2026, kind: "BINGO" as const, look: "COVERS" as const, genre: "", name: null, format: null, number, shape: "CAT" as const, squares: squares.map((one) => ({ ...square(one.place, one.asks), ...one })) });

  it("deals a card, others each time, without keeping it", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    const [first, second] = [await dealBingo("user-1", 2026), await dealBingo("user-1", 2026)];
    expect(new Set(first.prompts).size).toBe(24);
    expect(second.prompts).not.toEqual(first.prompts);
    expect(Object.values(BingoShape)).toContain(first.shape);
    expect(first.fillable).toBe(0);
    expect(model.listTbrBooks).toHaveBeenCalledWith("user-1");
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  it("starts with the card the reader saw", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c4" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c1", kind: "ALPHABET", genre: "", name: null }, { id: "c4", kind: "BINGO", genre: "", name: null }]);
    expect(await startChallenge("user-1", 2026, "BINGO", "", { prompts, shape: "SUN" })).toBe(2);
    expect(model.createChallenge).toHaveBeenCalledWith("user-1", { year: 2026, kind: "BINGO", genre: "", number: 1, shape: "SUN" }, bingoSquares(prompts), "tx");
  });

  it("deals no prompt of the year's other cards, and none once too few are left", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    vi.mocked(model.listChallenges).mockResolvedValue([alphabet, card("c4", 1, bingoSquares(prompts))]);
    const dealt = await dealBingo("user-1", 2026);
    expect(dealt.prompts.filter((one) => prompts.includes(one))).toEqual([]);
    expect(model.listChallenges).toHaveBeenCalledWith("user-1", 2026);
    vi.mocked(model.listChallenges).mockResolvedValue([card("c4", 1, bingoSquares(PROMPTS.slice(24).map(({ asks }) => asks)))]);
    expect((await dealBingo("user-1", 2026)).prompts.toSorted()).toEqual(prompts.toSorted());
    vi.mocked(model.listChallenges).mockResolvedValue([card("c4", 1, bingoSquares(PROMPTS.slice(23).map(({ asks }) => asks)))]);
    await expect(dealBingo("user-1", 2026)).rejects.toThrow(ValidationError);
  });

  it("starts another only once the others are full, with other prompts", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c5" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c4", kind: "BINGO", genre: "", name: null }, { id: "c5", kind: "BINGO", genre: "", name: null }]);
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    const start = (some: string[]) => startChallenge("user-1", 2026, "BINGO", "", { prompts: some, shape: "STAR" });
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dracula", "Classics")]);
    // The first of the year was removed, and this one is the second.
    vi.mocked(model.listChallenges).mockResolvedValue([card("c4", 2, [square(1, "A classic"), square(2, "Magic")])]);
    await expect(start(others)).rejects.toThrow("Fill the bingo card you have");
    vi.mocked(model.listChallenges).mockResolvedValue([alphabet, card("c4", 2, [square(1, "A classic")])]);
    await expect(start(prompts)).rejects.toThrow("Shuffle it");
    expect(model.createChallenge).not.toHaveBeenCalled();
    expect(await start(others)).toBe(2);
    expect(model.createChallenge).toHaveBeenCalledWith("user-1", { year: 2026, kind: "BINGO", genre: "", number: 3, shape: "STAR" }, bingoSquares(others), "tx");
  });

  it("has a book on only one of the bingos, though still on the other challenges", async () => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([]);
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dracula", "Classics"), read("r2", "Emma", "Classics")]);
    const one = [square(1, "One-word title")];
    vi.mocked(model.listChallenges).mockResolvedValue([alphabet, card("c4", 1, one), card("c5", 2, one), card("c6", 3, one)]);
    const found = (await getChallenges("user-1", 2026)).map(({ squares }) => squares.map((each) => each.read?.title));
    expect(found).toEqual([[undefined, "Dracula", "Emma"], ["Dracula"], ["Emma"], [undefined]]);
  });

  it("fills the squares the TBR makes hardest first, and reads the TBR only for a bingo", async () => {
    const waiting = { id: "b1", coverUrl: null, ...own, book: { title: "Emma", authors: [], coverUrl: null, ...catalog() } };
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dracula", "Classics")]);
    vi.mocked(model.listTbrBooks).mockResolvedValue([waiting]);
    await getChallenges("user-1", 2026);
    expect(model.listTbrBooks).not.toHaveBeenCalled();
    vi.mocked(model.listChallenges).mockResolvedValue([card("c4", 1, [square(1, "One-word title"), square(2, "A classic")])]);
    const [{ shape, squares, filled }] = await getChallenges("user-1", 2026);
    expect(shape).toBe("CAT");
    expect(squares.map((one) => one.read?.title)).toEqual([undefined, "Dracula"]);
    expect(filled).toBe(1);
    expect(model.listTbrBooks).toHaveBeenCalledExactlyOnceWith("user-1");
  });

  it("refuses a card that isn't a whole one from the list", async () => {
    for (const wrong of [[], prompts.slice(1), [...prompts.slice(1), prompts[1]], [...prompts.slice(1), "Written by hand"]]) {
      await expect(startChallenge("user-1", 2026, "BINGO", "", { prompts: wrong, shape: "CAT" })).rejects.toThrow(ValidationError);
    }
    await expect(startChallenge("user-1", 2026, "BINGO")).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "BINGO", "Romance", { prompts, shape: "CAT" })).rejects.toThrow(ValidationError);
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  describe("changing a square's book", () => {
    const first = (change?: Partial<SquareChange>) => card("c4", 1, [square(1, "A classic", change), square(2, "Magic")]);
    const show = (...cards: ReturnType<typeof card>[]) => {
      vi.mocked(model.findChallenge).mockResolvedValue(cards[0]);
      vi.mocked(model.listChallenges).mockResolvedValue(cards);
    };
    const titles = async () => (await getChallenges("user-1", 2026)).map(({ squares }) => squares.map(({ read: one, isChanged }) => [one?.title, isChanged]));

    beforeEach(() => {
      vi.mocked(model.listTbrBooks).mockResolvedValue([]);
      vi.mocked(model.changeSquare).mockResolvedValue(true);
      vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dracula", "Classics"), read("r2", "Zorro", "Classics"), read("r3", "Dune", "Fantasy"), read("r4", "Emma", "Romance")]);
      show(first());
    });

    it("offers the year's finished books that are on no bingo, those that fit first", async () => {
      expect((await listSquareChoices("user-1", "c4", 1)).map(({ id, isFitting }) => [id, isFitting])).toEqual([["r2", true], ["r3", false], ["r4", false]]);
      expect(model.findChallenge).toHaveBeenCalledWith("user-1", "c4");
      show(first(), card("c5", 2, [square(1, "A romance")]));
      expect((await listSquareChoices("user-1", "c4", 1)).map(({ title }) => title)).toEqual(["Zorro", "Dune"]);
    });

    it("keeps the one chosen, though it doesn't fit, and only once", async () => {
      await changeSquareBook("user-1", "c4", 1, "r3");
      const change = { readId: "r3", keptEmpty: false, passedOver: ["r1"] };
      expect(model.changeSquare).toHaveBeenCalledExactlyOnceWith("user-1", "c4", 1, null, change);
      show(first(change));
      expect(await titles()).toEqual([[["Dune", true], [undefined, false]]]);
      await expect(changeSquareBook("user-1", "c4", 1, "r2")).rejects.toThrow("already changed");
      await expect(listSquareChoices("user-1", "c4", 1)).rejects.toThrow("already changed");
    });

    it("leaves it empty until a new read fits", async () => {
      await changeSquareBook("user-1", "c4", 1, null);
      const change = { readId: null, keptEmpty: true, passedOver: ["r1", "r2", "r3", "r4"] };
      expect(model.changeSquare).toHaveBeenCalledWith("user-1", "c4", 1, null, change);
      show(first(change));
      expect(await titles()).toEqual([[[undefined, true], [undefined, false]]]);
      vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Dracula", "Classics"), read("r9", "Persuasion", "Classics")]);
      expect(await titles()).toEqual([[["Persuasion", true], [undefined, false]]]);
    });

    it("keeps a chosen book off the other cards, whichever comes first", async () => {
      show(card("c4", 1, [square(1, "A classic")]), card("c5", 2, [square(1, "Magic", { readId: "r1", passedOver: ["r3"] })]));
      expect(await titles()).toEqual([[["Zorro", false]], [["Dracula", true]]]);
    });

    it("fills by itself again when the chosen read is gone", async () => {
      show(first({ readId: "gone", passedOver: ["r1"] }));
      expect(await titles()).toEqual([[["Zorro", false], [undefined, false]]]);
    });

    it("adds one to an empty square, which is its one change", async () => {
      expect((await listSquareChoices("user-1", "c4", 2)).map(({ id }) => id)).toEqual(["r3", "r4", "r2"]);
      await changeSquareBook("user-1", "c4", 2, "r4");
      const change = { readId: "r4", keptEmpty: false, passedOver: [] };
      expect(model.changeSquare).toHaveBeenCalledExactlyOnceWith("user-1", "c4", 2, null, change);
      show(card("c4", 1, [square(1, "A classic"), square(2, "Magic", change)]));
      expect(await titles()).toEqual([[["Dracula", false], ["Emma", true]]]);
      await expect(changeSquareBook("user-1", "c4", 2, "r3")).rejects.toThrow("already changed");
    });

    it("refuses one that's used, unknown or on another challenge, and emptying an empty square", async () => {
      for (const id of ["r1", "r99"]) await expect(changeSquareBook("user-1", "c4", 1, id)).rejects.toThrow("can't be chosen");
      await expect(changeSquareBook("user-1", "c4", 2, null)).rejects.toThrow("no book to take out");
      await expect(changeSquareBook("user-1", "c4", 9, "r2")).rejects.toThrow(NotFoundError);
      vi.mocked(model.findChallenge).mockResolvedValue(alphabet);
      await expect(changeSquareBook("user-1", "c1", 4, "r2")).rejects.toThrow("fills by itself");
      vi.mocked(model.findChallenge).mockResolvedValue(null);
      await expect(listSquareChoices("user-2", "c4", 1)).rejects.toThrow(NotFoundError);
      expect(model.changeSquare).not.toHaveBeenCalled();
    });

    it("says so when it was changed meanwhile", async () => {
      vi.mocked(model.changeSquare).mockResolvedValue(false);
      await expect(changeSquareBook("user-1", "c4", 1, "r2")).rejects.toThrow("already changed");
    });
  });
});

it("only shows the challenges of a year that's over", async () => {
  vi.mocked(model.findChallenge).mockResolvedValue({ ...alphabet, year: 2025, kind: "BINGO" });
  await expect(startChallenge("user-1", 2025, "ALPHABET")).rejects.toThrow(ClosedYearError);
  await expect(dealBingo("user-1", 2025)).rejects.toThrow(ClosedYearError);
  await expect(listSquareChoices("user-1", "c1", 3)).rejects.toThrow(ClosedYearError);
  await expect(changeSquareBook("user-1", "c1", 3, "r1")).rejects.toThrow(ClosedYearError);
  await expect(removeChallenge("user-1", "c1")).rejects.toThrow(ClosedYearError);
  for (const change of [model.createChallenge, model.changeSquare, model.deleteChallenge]) expect(change).not.toHaveBeenCalled();
});

describe("the author challenge", () => {
  const NAMES = Array.from({ length: 11 }, (_, index) => `Author ${index}`);
  const waiting = (name: string) => ({ id: name, coverUrl: null, ...own, book: { title: name, authors: [name], coverUrl: null, ...catalog() } });

  beforeEach(() => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([...NAMES, "Known Author"].map(waiting));
    vi.mocked(model.listKnownAuthors).mockResolvedValue(["Author, Known"]);
  });

  it("deals 10 authors of the TBR the reader hasn't read, others each time", async () => {
    const cards = await Promise.all(Array.from({ length: 20 }, () => dealAuthors("user-1", 2026)));
    for (const card of cards) {
      expect(new Set(card).size).toBe(10);
      expect(NAMES).toEqual(expect.arrayContaining(card));
    }
    expect(new Set(cards.map(String)).size).toBeGreaterThan(1);
    expect(model.listKnownAuthors).toHaveBeenCalledWith("user-1");
  });

  it("deals none with too few, or for a closed year", async () => {
    await expect(dealAuthors("user-1", 2024)).rejects.toThrow(ClosedYearError);
    vi.mocked(model.listTbrBooks).mockResolvedValue(NAMES.slice(0, 9).map(waiting));
    await expect(dealAuthors("user-1", 2026)).rejects.toThrow("at least 10 authors");
  });

  it("starts with the authors shown, and refuses any that aren't new", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c9" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c9", kind: "AUTHORS", genre: "", name: null }]);
    const card = NAMES.slice(0, 10);
    expect(await startChallenge("user-1", 2026, "AUTHORS", "", undefined, card)).toBe(1);
    const [, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect(challenge).toEqual({ year: 2026, kind: "AUTHORS", genre: "", number: 1, shape: null });
    expect(squares.map(({ asks }) => asks)).toEqual(card);
    await expect(startChallenge("user-1", 2026, "AUTHORS", "", undefined, [...card.slice(1), "Known Author"])).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "AUTHORS")).rejects.toThrow(ValidationError);
    expect(model.createChallenge).toHaveBeenCalledTimes(1);
  });

  it("fills a square with a book by its author, their name as the reader edited it", async () => {
    const edited = read("r1", "Edited");
    edited.userBook.authors = ["Author 1"];
    const plain = read("r2", "Plain");
    plain.userBook.book.authors = ["Author 0"];
    vi.mocked(model.listFinishedReads).mockResolvedValue([edited, plain, { ...plain, id: "r3" }]);
    vi.mocked(model.listChallenges).mockResolvedValue([{ ...alphabet, kind: "AUTHORS", squares: [square(1, "Author 0"), square(2, "Author 1"), square(3, "Author 2")] }]);
    const [{ squares, filled }] = await getChallenges("user-1", 2026);
    expect(squares.map((one) => one.read?.title)).toEqual(["Plain", "Edited", undefined]);
    expect(filled).toBe(2);
  });
});

describe("the genre challenge", () => {
  const GENRES = Array.from({ length: 13 }, (_, index) => `Genre ${index}`);
  const waiting = (genre: string) => ({ id: genre, coverUrl: null, ...own, book: { title: genre, authors: [], coverUrl: null, ...catalog(genre) } });

  beforeEach(() => {
    vi.mocked(model.listTbrBooks).mockResolvedValue([...GENRES, "Genre 0"].map(waiting));
  });

  it("deals 12 genres of the TBR, none twice", async () => {
    const card = await dealGenres("user-1", 2026);
    expect(new Set(card).size).toBe(12);
    expect(GENRES).toEqual(expect.arrayContaining(card));
  });

  it("deals none with too few, or for a closed year", async () => {
    await expect(dealGenres("user-1", 2024)).rejects.toThrow(ClosedYearError);
    vi.mocked(model.listTbrBooks).mockResolvedValue([...GENRES.slice(0, 11), "Genre 0"].map(waiting));
    await expect(dealGenres("user-1", 2026)).rejects.toThrow("at least 12 genres");
  });

  it("starts with the genres shown, and refuses one the TBR doesn't have", async () => {
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c9" });
    vi.mocked(model.listStarted).mockResolvedValue([{ id: "c9", kind: "GENRES", genre: "", name: null }]);
    const card = GENRES.slice(0, 12);
    expect(await startChallenge("user-1", 2026, "GENRES", "", undefined, card)).toBe(1);
    expect(vi.mocked(model.createChallenge).mock.calls[0][2].map(({ asks }) => asks)).toEqual(card);
    await expect(startChallenge("user-1", 2026, "GENRES", "", undefined, [...card.slice(1), "War"])).rejects.toThrow(ValidationError);
    await expect(startChallenge("user-1", 2026, "GENRES")).rejects.toThrow(ValidationError);
    expect(model.createChallenge).toHaveBeenCalledTimes(1);
  });

  it("fills a square with the first book of its genre, and says when it was finished", async () => {
    vi.mocked(model.listFinishedReads).mockResolvedValue([read("r1", "Emma", "Romance"), read("r2", "It", "Horror"), read("r3", "Persuasion", "Romance")]);
    vi.mocked(model.listChallenges).mockResolvedValue([{ ...alphabet, kind: "GENRES", squares: [square(1, "Horror"), square(2, "Romance"), square(3, "War")] }]);
    const [{ squares, filled }] = await getChallenges("user-1", 2026);
    expect(squares.map((one) => one.read?.title)).toEqual(["It", "Emma", undefined]);
    expect(squares[0].read?.ended).toEqual({ date: new Date("2026-05-01"), precision: "DAY" });
    expect(filled).toBe(2);
  });
});

it("starts none once the page that lists them is full", async () => {
  vi.mocked(model.listStarted).mockResolvedValue(Array.from({ length: 12 }, (_, index) => ({ id: `t${index}`, kind: "TROPES" as const, genre: `Genre ${index}`, name: null })));
  await expect(startCustom("user-1", 2026, { name: "Mine", format: "CHECKLIST", prompts: ["One"] })).rejects.toThrow("no room left");
  expect(model.listStarted).toHaveBeenCalledWith("user-1", 2026);
  expect(model.createChallenge).not.toHaveBeenCalled();
});

describe("a custom challenge", () => {
  const custom = (id: string, number: number, ...squares: ReturnType<typeof square>[]) => ({ id, year: 2026, kind: "CUSTOM" as const, look: "COVERS" as const, genre: "", name: "Summer", format: null, number, shape: null, squares });
  const card = { name: "Summer", format: "STAMPS" as const, prompts: ["By the sea", "A gift"] };
  const show = (...cards: ReturnType<typeof custom>[]) => {
    vi.mocked(model.listChallenges).mockResolvedValue(cards);
    vi.mocked(model.findChallenge).mockResolvedValue(cards[0]);
  };

  it("starts with what the reader wrote, numbered after the others", async () => {
    show(custom("c1", 1, square(1, "Full", { readId: "r1" })), custom("c3", 3));
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c9" });
    vi.mocked(model.listStarted).mockResolvedValue(["c1", "c3", "c9"].map((id) => ({ id, kind: "CUSTOM", genre: "", name: "Summer" })));
    expect(await startCustom("user-1", 2026, card)).toBe(3);
    expect(model.createChallenge).toHaveBeenCalledWith(
      "user-1",
      { year: 2026, kind: "CUSTOM", genre: "", name: "Summer", format: "STAMPS", number: 4, shape: null },
      [{ place: 1, asks: "By the sea" }, { place: 2, asks: "A gift" }],
      "tx",
    );
  });

  it("deals a bingo around its free square, with a shape", async () => {
    show();
    vi.mocked(model.createChallenge).mockResolvedValue({ id: "c9" });
    vi.mocked(model.listStarted).mockResolvedValue([]);
    await startCustom("user-1", 2026, { name: "Summer", format: "BINGO", prompts: Array.from({ length: 24 }, (_, index) => `Prompt ${index}`) });
    const [, challenge, squares] = vi.mocked(model.createChallenge).mock.calls[0];
    expect(challenge.format).toBe("BINGO");
    expect(challenge.shape).toBeTruthy();
    expect(squares.map(({ place }) => place)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  });

  it("waits until the one there is is full, whatever its format", async () => {
    show(custom("c1", 1, square(1, "Full", { readId: "r1" }), square(2, "Empty")));
    await expect(startCustom("user-1", 2026, card)).rejects.toThrow("Fill the custom challenge");
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  it("is refused past the year's limit, in a closed or unknown year, and without its prompts", async () => {
    show(...Array.from({ length: 10 }, (_, index) => custom(`c${index}`, index + 1)));
    await expect(startCustom("user-1", 2026, card)).rejects.toThrow(ValidationError);
    await expect(startCustom("user-1", 2025, card)).rejects.toThrow(ClosedYearError);
    await expect(startCustom("user-1", 2020, card)).rejects.toThrow(NotFoundError);
    await expect(startChallenge("user-1", 2026, "CUSTOM")).rejects.toThrow(ValidationError);
    expect(model.createChallenge).not.toHaveBeenCalled();
  });

  it("only has the books the reader chose, while they're the year's", async () => {
    show(custom("c1", 1, square(1, "Dune"), square(2, "A gift", { readId: "r2" }), square(3, "Old", { readId: "r99" })));
    const [{ name, format, squares, filled }] = await getChallenges("user-1", 2026);
    expect([name, format]).toEqual(["Summer", null]);
    expect(squares.map((one) => one.read?.title)).toEqual([undefined, "Dracula", undefined]);
    expect(filled).toBe(1);
  });

  it("offers the finished books not on it, whatever other challenges have", async () => {
    show(custom("c1", 1, square(1, "A gift", { readId: "r2" }), square(2, "Free")), custom("c2", 2, square(1, "Other", { readId: "r1" })));
    expect((await listSquareChoices("user-1", "c1", 2)).map(({ title }) => title)).toEqual(["Dune", "Emma"]);
    await expect(changeSquareBook("user-1", "c1", 2, "r2")).rejects.toThrow("can't be chosen");
  });

  it("changes a book as often as the reader likes, or takes it out", async () => {
    show(custom("c1", 1, square(1, "A gift", { readId: "r2" })));
    vi.mocked(model.changeSquare).mockResolvedValue(true);
    await changeSquareBook("user-1", "c1", 1, "r3");
    expect(model.changeSquare).toHaveBeenLastCalledWith("user-1", "c1", 1, "r2", { readId: "r3", keptEmpty: false, passedOver: [] });
    await changeSquareBook("user-1", "c1", 1, null);
    expect(model.changeSquare).toHaveBeenLastCalledWith("user-1", "c1", 1, "r2", { readId: null, keptEmpty: false, passedOver: [] });
    vi.mocked(model.changeSquare).mockResolvedValue(false);
    await expect(changeSquareBook("user-1", "c1", 1, "r3")).rejects.toThrow("in the meantime");
  });
});
