import { BookFormat, LengthCategory } from "@/generated/prisma/enums";
import { normalizeAuthorName } from "@/server/books/dedupe";
import type {
  AskedQuestion,
  BookTraits,
  LengthChoice,
  LibrarianAnswers,
  LibrarianQuestion,
  Mood,
  SeriesChoice,
  TbrBook,
} from "@/types/librarian.type";

// How the Librarian picks (Phase 9g). `chance(count)` gives a whole number from
// 0 up to, not including, count: it's passed in, so the picking stays pure.

const NONE: ReadonlySet<string> = new Set();

// Any of the books but those already picked in this visit, oldest first in
// `picked`. Once they all were, it starts over, without repeating the last one
// unless it's the only book. Those `favored` come before the others (F37).
export function pickAny(ids: readonly string[], picked: readonly string[], chance: (count: number) => number, favored: ReadonlySet<string> = NONE) {
  const pickFrom = (from: readonly string[]) => {
    const first = from.filter((id) => favored.has(id));
    const among = first.length ? first : from;
    return among[chance(among.length)];
  };
  const skip = new Set(picked);
  const fresh = ids.filter((id) => !skip.has(id));
  if (fresh.length) return { id: pickFrom(fresh), startedOver: false };
  const others = ids.filter((id) => id !== picked.at(-1));
  const again = others.length ? others : ids;
  return again.length ? { id: pickFrom(again), startedOver: true } : null;
}

// No mood is saved with a book, so each one stands for some of the curated
// genres and tropes, and for words in the tags.
export const MOODS: Record<Mood, { genres: string[]; tropes: string[]; tags: string[] }> = {
  COZY: {
    genres: [],
    tropes: ["The Small Town"],
    tags: ["cozy", "small town", "sweet", "clean romance", "feel good", "heartwarming"],
  },
  FUNNY: {
    genres: [],
    tropes: [],
    tags: ["humor", "funny", "comedy", "rom com", "romcom", "witty", "lighthearted"],
  },
  // Not the tag "romance" alone: thrillers and epic fantasies have it too.
  ROMANTIC: { genres: ["Romance"], tropes: [], tags: ["romantasy", "paranormal romance", "slow burn", "love story"] },
  DARK: {
    genres: ["Thriller", "Horror", "True Crime"],
    tropes: ["The Stalker", "The Haunted House"],
    tags: ["dark", "suspense", "crime", "thriller", "psychological", "gothic", "horror"],
  },
  MAGICAL: {
    genres: ["Fantasy", "Paranormal"],
    tropes: ["Magical School", "Forbidden Magic"],
    tags: ["magic", "fantasy", "paranormal", "supernatural", "vampires", "werewolves", "witches", "fae", "dragons"],
  },
  EMOTIONAL: {
    genres: [],
    tropes: ["Coming of Age", "Family Drama", "A Death in the Family"],
    tags: ["emotional", "family drama", "coming of age", "grief"],
  },
};

export const LENGTHS: Record<LengthChoice, LengthCategory[]> = {
  FAST: [LengthCategory.NOVELLA, LengthCategory.SHORT],
  MEDIUM: [LengthCategory.MEDIUM],
  LONG: [LengthCategory.LONG],
};

export const SERIES_CHOICES: SeriesChoice[] = ["SERIES", "STANDALONE"];

// The order they're asked in: each one only offers what the answers before it
// leave, so those that matter most to the reader (the format, the mood and the
// series) come first and are never given up for a later one.
const QUESTIONS: LibrarianQuestion[] = ["format", "mood", "series", "genre", "trope", "length"];

// Each of those three outweighs all the others together.
const WEIGHTS: Record<LibrarianQuestion, number> = { format: 5, mood: 5, series: 5, genre: 1, trope: 1, length: 1 };

const keysOf = <T extends string>(record: Record<T, unknown>) => Object.keys(record) as T[];

// Whole words, so "dark" finds "dark romance" but not "darkness".
const taggedWith = (tags: string[], words: string[]) =>
  tags.some((tag) => {
    const text = ` ${tag.toLowerCase().replaceAll("-", " ")} `;
    return words.some((word) => text.includes(` ${word} `));
  });

const hasMood = ({ genre, trope, tags }: TbrBook, mood: Mood) => {
  const signs = MOODS[mood];
  return (
    (genre !== null && signs.genres.includes(genre)) ||
    (trope !== null && signs.tropes.includes(trope)) ||
    taggedWith(tags, signs.tags)
  );
};

// Series aren't saved either: the title ("Book 2", "#1", "2 - New Moon") or the
// tags tell. With no sign of one, a book is only a standalone when tagged so or
// when it's its author's only book on the TBR: "Heir of Fire" doesn't say it's
// in a series, but its author's other books are there. Otherwise it's unknown,
// and meets neither answer.
const TITLE_IN_SERIES =
  /\b(?:books?|vol\.?|volume|no\.)\s{0,3}\d|#\d|\b(?:series|série|trilogy|duology|saga)\b|^\d{1,2}[ _]|[a-z] \d{1,2} - | - \d{1,2} /i;
const SERIES_TAGS = ["series", "sequel", "prequel", "trilogy", "duology", "saga", "finale"];
const seriesOf = ({ title, tags }: TbrBook, isOnlyByAuthor: boolean): SeriesChoice[] => {
  const names = tags.map((tag) => tag.toLowerCase());
  if (names.includes("standalone")) return ["STANDALONE"];
  const telling = names.filter((tag) => tag !== "family saga");
  if (TITLE_IN_SERIES.test(title) || taggedWith(telling, SERIES_TAGS)) return ["SERIES"];
  return isOnlyByAuthor ? ["STANDALONE"] : [];
};

// Amazon's documents can have "Unknown" as their author.
const authorNames = ({ authors }: TbrBook) =>
  new Set(authors.map(normalizeAuthorName).filter((name) => name && name !== "unknown"));

// Every book's traits, in the same order. They go by the whole TBR.
export function traitsOf(books: TbrBook[]): BookTraits[] {
  const written = new Map<string, number>();
  for (const name of books.flatMap((book) => [...authorNames(book)])) written.set(name, (written.get(name) ?? 0) + 1);
  return books.map((book) => {
    const authors = [...authorNames(book)];
    return bookTraits(book, authors.length > 0 && authors.every((name) => written.get(name) === 1));
  });
}

function bookTraits(book: TbrBook, isOnlyByAuthor: boolean): BookTraits {
  const { genre, trope, lengthCategory, formats } = book;
  return {
    mood: keysOf(MOODS).filter((mood) => hasMood(book, mood)),
    genre: genre ? [genre] : [],
    trope: trope ? [trope] : [],
    length: keysOf(LENGTHS).filter((length) => lengthCategory !== null && LENGTHS[length].includes(lengthCategory)),
    format: formats,
    series: seriesOf(book, isOnlyByAuthor),
  };
}

const meets = (traits: BookTraits, question: LibrarianQuestion, answer: string | undefined) =>
  !answer || (traits[question] as string[]).includes(answer);

// The questions worth asking, given the answers so far. Each offers only what
// a book meeting every earlier answer has, so the answers always leave a
// match, and it's left out once no answer could narrow them any further.
export function questionsFor(books: BookTraits[], answers: LibrarianAnswers): AskedQuestion[] {
  const asked: AskedQuestion[] = [];
  let left = books;
  for (const id of QUESTIONS) {
    const counts = new Map<string, number>();
    for (const name of left.flatMap((traits): string[] => traits[id])) counts.set(name, (counts.get(name) ?? 0) + 1);
    const byCount = [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b));
    const options = byCount.map(([name]) => name);
    if (byCount.some(([, count]) => count < left.length)) {
      asked.push({ id, options: inOrder(id, options), left: left.length });
    }
    left = left.filter((traits) => meets(traits, id, answers[id]));
  }
  return asked;
}

// How many books meet every answer.
export const countMatches = (books: BookTraits[], answers: LibrarianAnswers) =>
  books.filter((traits) => QUESTIONS.every((question) => meets(traits, question, answers[question]))).length;

// Fixed choices keep their order; genres and tropes go by how common they are.
const FIXED_ORDER: Partial<Record<LibrarianQuestion, string[]>> = {
  mood: keysOf(MOODS),
  length: keysOf(LENGTHS),
  format: Object.values(BookFormat),
  series: SERIES_CHOICES,
};
const inOrder = (id: LibrarianQuestion, options: string[]) =>
  FIXED_ORDER[id]?.filter((option) => options.includes(option)) ?? options;

// At random among the books meeting every answer. Only when none does any more
// (the TBR changed since the page opened), the closest ones, with what they miss.
// The answers come before the books `favored`.
export function pickByAnswers(
  books: TbrBook[],
  answers: LibrarianAnswers,
  picked: readonly string[],
  chance: (count: number) => number,
  favored: ReadonlySet<string> = NONE,
) {
  const scored = traitsOf(books).map((traits, index) => {
    const missed = QUESTIONS.filter((question) => !meets(traits, question, answers[question]));
    return { id: books[index].id, missed, cost: missed.reduce((sum, question) => sum + WEIGHTS[question], 0) };
  });
  const lowest = Math.min(...scored.map(({ cost }) => cost));
  const closest = scored.filter(({ cost }) => cost === lowest);
  const pick = pickAny(
    closest.map(({ id }) => id),
    picked,
    chance,
    favored,
  );
  return pick && { ...pick, missed: closest.find(({ id }) => id === pick.id)?.missed ?? [] };
}

export const DICE = [4, 6, 8, 10, 12, 20] as const;
export const MAX_DICE_BOOKS = 20;

// The smallest die with a number for every book.
export const dieFor = (count: number) => DICE.find((sides) => sides >= count) ?? MAX_DICE_BOOKS;

// Landing on a number with no book rolls again, but only so many times, so the
// reader never waits long.
const MAX_EMPTY_ROLLS = 2;

// The numbers rolled, ending on one that has a book. The books take the first
// `count` numbers, each as likely as the others.
export function rollDie(sides: number, count: number, chance: (count: number) => number) {
  const rolls: number[] = [];
  while (rolls.length < MAX_EMPTY_ROLLS) {
    const roll = chance(sides) + 1;
    rolls.push(roll);
    if (roll <= count) return rolls;
  }
  return [...rolls, chance(count) + 1];
}
