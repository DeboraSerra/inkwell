import { DatePrecision } from "@/generated/prisma/enums";
import { bingoSquares } from "@/server/challenges/bingo.rules";
import { graveDates } from "@/server/graveyard/graveyard.rules";
import { matrixPairs, matrixPlaces } from "@/server/matrix/matrix.rules";
import { mosaicBands, mosaicGenres } from "@/server/stats/mosaic.rules";
import type { Challenge } from "@/types/challenges.type";
import type { DrawerRow } from "@/types/drawers.type";
import type { Grave } from "@/types/graveyard.type";
import type { JournalData, JournalPage, JournalSection, TrackerDay } from "@/types/journal.type";
import type { MatrixChoice } from "@/types/matrix.type";
import type { FinishedBook, MosaicSquare } from "@/types/stats.type";
import type { ExampleRead } from "@/types/welcome.type";
import { EXAMPLE_BOOKS } from "./example-books";
import { journalPages } from "./journal-pages";

// The made-up year in the public home page's journal (F32e): only these books and what's
// below, never a reader's. Each page's data is worked out as the app does, so they agree.

const SECTIONS: readonly JournalSection[] = [
  { slug: "about", title: "Welcome to Inkwell", more: ["Why I made it"], isBuilt: true },
  { slug: "reading-tracker", title: "Reading tracker", isBuilt: true, isHighlighted: true },
  { slug: "authors", title: "Author tracker", isBuilt: true, isHighlighted: true },
  { slug: "mosaic", title: "Reading mosaic", isBuilt: true, isHighlighted: true },
  { slug: "booktris", title: "Booktris", isBuilt: true, isHighlighted: true },
  { slug: "genres", title: "Genre challenge", isBuilt: true },
  { slug: "bingo", title: "Bingo", isBuilt: true },
  { slug: "favorites", title: "Book of the month", isBuilt: true, isHighlighted: true },
  { slug: "matrix", title: "Book matrix", isBuilt: true, isHighlighted: true },
  { slug: "graveyard", title: "DNF graveyard", isBuilt: true, isHighlighted: true },
];

// They have no address of their own: these only tell them apart.
export const examplePages = (year: number): JournalPage[] =>
  journalPages(year, SECTIONS, { mosaic: 2 }).map((page) => ({ ...page, path: page.path.replace(`/journal/${year}`, "#journal") }));

export const COVER_PATH = "#journal";
export const CONTENTS_PATH = "#journal/contents";

const PAGES_A_DAY = 65;
// A day off after every so many books.
const REST = 5;

const coverUrl = (cover: number | null) => (cover ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg` : null);

// Read one after another from the first of January.
export function exampleReads(): ExampleRead[] {
  let day = 0;
  return EXAMPLE_BOOKS.map(({ cover, ...book }, index) => {
    const first = day;
    const last = first + Math.max(1, Math.round(book.pages / PAGES_A_DAY)) - 1;
    day = last + 1 + (index % REST === REST - 1 ? 1 : 0);
    return { ...book, id: `example-${index}`, coverUrl: coverUrl(cover), first, last };
  });
}

const dateOf = (year: number, day: number) => new Date(Date.UTC(year, 0, 1 + day));
const partial = (year: number, day: number) => ({ date: dateOf(year, day), precision: DatePrecision.DAY });
const monthOf = (year: number, { last }: ExampleRead) => dateOf(year, last).getUTCMonth() + 1;

// Some days more than others, and all of the book in the end.
function daysOf(year: number, { id, title, first, last }: ExampleRead): TrackerDay[] {
  const shares = Array.from({ length: last - first + 1 }, (_, index) => 3 + ((first + index * 2) % 4));
  const whole = shares.reduce((sum, share) => sum + share, 0);
  let before = 0;
  let read = 0;
  return shares.map((share, index) => {
    read += share;
    const position = Math.round((read / whole) * 100);
    const percent = position - before;
    before = position;
    return { day: dateOf(year, first + index).toISOString().slice(0, 10), percent, books: [{ id, title, percent }] };
  });
}

const BINGO: readonly (readonly [asks: string, title: string])[] = [
  ["A romance", "Pride and Prejudice"],
  ["By the sea", "Treasure Island"],
  ["A scary story", "Dracula"],
  ["Makes you laugh", "Three Men in a Boat"],
  ["A sleuth", "The Hound of the Baskervilles"],
  ["Time travel", "The Time Machine"],
  ["One-word title", "Emma"],
  ["Magic", "The Wonderful Wizard of Oz"],
  ["Set in France", "The Three Musketeers"],
  ["A color in the title", "White Fang"],
  ["A holiday story", "A Christmas Carol"],
  ["A spy", "The Thirty-Nine Steps"],
  ["Second chance", "Persuasion"],
  ["An animal", "Black Beauty"],
  ["A mystery", "The Moonstone"],
  ["In space", "A Princess of Mars"],
  ["Starts with “The”", "The Secret Garden"],
  ["Someone rich", "The Great Gatsby"],
  ["Forbidden love", "Romeo and Juliet"],
  ["A number in the title", "Around the World in Eighty Days"],
  ["War", "The Red Badge of Courage"],
  ["Coming of age", "Jane Eyre"],
  ["A murder", "The Mysterious Affair at Styles"],
  ["Fairy tale", "The Snow Queen"],
];

// The last two have no book yet.
const GENRES = ["Romance", "Mystery", "Horror", "Adventure", "Science Fiction", "Fantasy", "Biography", "Poetry", "War", "Thriller", "Food", "Short Stories"];

const MONTHLY = [
  "The Hound of the Baskervilles",
  "Cyrano de Bergerac",
  "The Moonstone",
  "The War of the Worlds",
  "Treasure Island",
  "The Adventures of Tom Sawyer",
  "The Invisible Man",
  "The Woman in White",
  "Frankenstein",
  "The Metamorphosis",
  "Walden",
  "A Little Princess",
];
// The months' books, the most liked first, and the pairs that went the other way.
const LIKED = [9, 3, 1, 5, 8, 4, 12, 2, 7, 10, 6, 11];
const UPSETS = new Set(["1-4", "6-12", "2-5", "4-8", "7-11", "3-10"]);

const GRAVES: readonly (Omit<Grave, "id" | "bookId" | "dates"> & { from: number; to: number })[] = [
  { title: "Ulysses", percent: 12, epitaph: "It was one day. It felt like a year.", from: 20, to: 41 },
  { title: "Moby-Dick", percent: 41, epitaph: "Too much whale.", from: 66, to: 95 },
  { title: "War and Peace", percent: 63, epitaph: "I lost the war, then the peace.", from: 120, to: 188 },
  { title: "Les Misérables", percent: 27, epitaph: "The sewers were a chapter too far.", from: 201, to: 230 },
  { title: "Finnegans Wake", percent: 2, epitaph: "riverrun, and so did I.", from: 262, to: 262 },
  { title: "Middlemarch", percent: 50, epitaph: "Gone in the middle, as named.", from: 300, to: 331 },
];

const WAITING: readonly (readonly [author: string, title: string])[] = [
  ["Jane Austen", "Lady Susan"],
  ["Arthur Conan Doyle", "The Valley of Fear"],
  ["Arthur Conan Doyle", "The Return of Sherlock Holmes"],
  ["Charles Dickens", "Oliver Twist"],
  ["Charles Dickens", "Little Dorrit"],
  ["Fyodor Dostoevsky", "Crime and Punishment"],
  ["Agatha Christie", "The Secret of Chimneys"],
  ["Jules Verne", "The Mysterious Island"],
  ["H. G. Wells", "The First Men in the Moon"],
  ["Wilkie Collins", "No Name"],
];

function authorsOf(reads: readonly ExampleRead[]): DrawerRow[] {
  const byAuthor = new Map<string, ExampleRead[]>();
  for (const read of reads) byAuthor.set(read.author, [...(byAuthor.get(read.author) ?? []), read]);
  return [...byAuthor]
    .map(([name, books]) => ({
      name,
      count: books.length,
      finished: books.map(({ id, title, coverUrl: url }) => ({ id, title, coverUrl: url })),
      tbr: WAITING.filter(([author]) => author === name).map(([, title]) => ({ id: title, title, coverUrl: null })),
    }))
    .sort((one, two) => two.count - one.count || one.name.localeCompare(two.name));
}

export function exampleJournal(year: number): Required<Pick<JournalData, "readingDays" | "authors" | "mosaic" | "favorites" | "matrix" | "graves">> & {
  dailyGoal: number;
  yearGoal: number;
  bingo: Challenge;
  genres: Challenge;
} {
  const reads = exampleReads();
  const asRead = (read?: ExampleRead) => read && { id: read.id, bookId: read.id, title: read.title, coverUrl: read.coverUrl, ended: partial(year, read.last) };
  const named = (title?: string) => reads.find((read) => read.title === title);

  const mosaicOf = mosaicGenres(reads.map(({ genre }) => genre));
  const squares = reads.map((read): MosaicSquare => ({
    id: read.id,
    book: { id: read.id, title: read.title },
    bands: mosaicBands({ started: partial(year, read.first), ended: partial(year, read.last), pageCount: read.pages, genre: read.genre }, mosaicOf),
    days: read.last - read.first + 1,
    pages: read.pages,
    genre: read.genre,
  }));

  const favorites = MONTHLY.map((title, index) => {
    const books = reads.filter((read) => monthOf(year, read) === index + 1).map((read): FinishedBook => ({ readId: read.id, id: read.id, title: read.title, coverUrl: read.coverUrl }));
    return { month: index + 1, pick: books.find((book) => book.title === title) ?? null, books };
  });
  const books = favorites.flatMap(({ month, pick }) => (pick ? [{ month, book: pick }] : []));
  const months = books.map(({ month }) => month);
  const choices = matrixPairs(months).map((pair): MatrixChoice => {
    const [better, other] = LIKED.filter((month) => pair.includes(month));
    return { pair, winner: UPSETS.has(pair.join("-")) ? other : better };
  });

  const card = (kind: "BINGO" | "GENRES", filled: Challenge["squares"]): Challenge => ({
    id: kind,
    kind,
    look: "TITLES",
    genre: "",
    shape: kind === "BINGO" ? "CAT" : null,
    squares: filled,
    filled: filled.filter(({ read }) => read).length,
  });

  return {
    dailyGoal: 15,
    yearGoal: reads.length,
    readingDays: reads.flatMap((read) => daysOf(year, read)),
    authors: authorsOf(reads),
    mosaic: { genres: mosaicOf, squares },
    favorites,
    matrix: { available: months, books, choices, places: matrixPlaces(months, choices) },
    bingo: card("BINGO", bingoSquares(BINGO.map(([asks]) => asks)).map((square) => ({ ...square, read: asRead(named(BINGO.find(([asks]) => asks === square.asks)?.[1])) ?? null }))),
    genres: card("GENRES", GENRES.map((asks, index) => ({ place: index + 1, asks, read: asRead(reads.findLast(({ genre }) => genre === asks)) ?? null }))),
    graves: GRAVES.map(({ from, to, ...grave }) => ({
      ...grave,
      id: grave.title,
      bookId: grave.title,
      dates: graveDates({ startedAt: dateOf(year, from), startedAtPrecision: DatePrecision.DAY, endedAt: dateOf(year, to), endedAtPrecision: DatePrecision.DAY }, year),
    })),
  };
}
