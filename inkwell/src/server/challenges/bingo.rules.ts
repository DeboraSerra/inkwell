import { BookFormat, LengthCategory } from "@/generated/prisma/enums";
import { mainTitle, normalizeTagText } from "@/server/books/dedupe";
import type { BingoPrompt, ChallengeBook, ChallengeCard, ChallengeSquare } from "@/types/challenges.type";
import { pickSome } from "./pick.rules";

// The bingo card (Phase 11g4): 24 prompts from a ready list, around a free square.
// Pure functions with no I/O. A prompt only asks what's known of nearly every book:
// page counts and years are missing from most imported ones, so none uses them.

// The middle square, which asks for nothing and isn't stored.
export const FREE_PLACE = 13;
export const BINGO_PROMPTS = 24;

// How many of a card's prompts are easy to fill from the TBR, chosen by the user. The
// others are drawn from at least this many of the hardest: those no book in it fits,
// or in a big TBR, those the fewest do. So a full card stays a challenge.
const EASY = 18;
const HARDEST = 12;

const genre =
  (...names: string[]) =>
  (book: ChallengeBook) =>
    book.genre !== null && names.includes(book.genre);

const trope =
  (...names: string[]) =>
  (book: ChallengeBook) =>
    book.trope !== null && names.includes(book.trope);

const tag =
  (...names: string[]) =>
  (book: ChallengeBook) =>
    book.tags.some((one) => names.includes(normalizeTagText(one)));

const either =
  (...tests: ((book: ChallengeBook) => boolean)[]) =>
  (book: ChallengeBook) =>
    tests.some((test) => test(book));

const length =
  (...lengths: LengthCategory[]) =>
  (book: ChallengeBook) =>
    book.length !== null && lengths.includes(book.length);

const wordsOf = (title: string) =>
  mainTitle(title)
    .toLowerCase()
    .match(/[\p{L}\p{N}'’]+/gu) ?? [];
const hasWord = (title: string, words: readonly string[]) =>
  wordsOf(title).some((word) => words.includes(word));

const NUMBERS = [
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "hundred",
  "thousand",
  "million",
  "first",
  "second",
  "third",
];
const COLORS = [
  "black",
  "white",
  "red",
  "blue",
  "green",
  "yellow",
  "gold",
  "golden",
  "silver",
  "pink",
  "purple",
  "orange",
  "brown",
  "gray",
  "grey",
  "scarlet",
  "crimson",
  "violet",
];

const LOVE = ["love", "loves", "loved", "lover", "lovers", "heart", "hearts", "kiss"];
const DEATH = ["death", "deaths", "dead", "deadly", "die", "dies", "dying", "murder", "murders", "kill", "killer", "killing"];
const NIGHT = ["night", "nights", "midnight", "dark", "darkness", "moon", "moonlight", "star", "stars", "starlight"];

const WEEK = 7;
const MONTH = 30;
const YEAR = 365;

// Kept by what they say, so one that is reworded or removed stays on the cards that
// have it, and nothing new fits it. At most 60 characters, in short words: a square
// is about 50px wide on a small phone. Enough for four cards a year, as no prompt is on two
// of them (asked by the user).
export const PROMPTS: readonly BingoPrompt[] = [
  { asks: "A romance", fits: genre("Romance") },
  { asks: "A mystery", fits: genre("Mystery") },
  { asks: "A fantasy", fits: genre("Fantasy") },
  { asks: "A thriller", fits: genre("Thriller") },
  { asks: "A classic", fits: genre("Classics") },
  { asks: "Science fiction", fits: genre("Science Fiction") },
  {
    asks: "Young adult",
    fits: either(
      genre("Young Adult"),
      tag("young adult", "teen", "teen romance"),
    ),
  },
  {
    asks: "A true story",
    fits: either(
      genre("Nonfiction", "Biography", "True Crime"),
      tag(
        "memoir",
        "biography",
        "autobiography",
        "nonfiction",
        "non-fiction",
        "true crime",
        "true story",
        "personal essays",
      ),
    ),
  },
  {
    asks: "A scary story",
    fits: either(genre("Horror"), tag("horror", "ghosts", "haunted house")),
  },
  {
    asks: "Set in the past",
    fits: either(
      genre("Historical Fiction"),
      tag(
        "historical",
        "historical fiction",
        "historical romance",
        "regency",
        "victorian",
        "victorian england",
        "medieval",
        "1920s",
        "19th century",
        "renaissance",
      ),
    ),
  },
  {
    asks: "Set in a small town",
    fits: tag(
      "small town",
      "small-town",
      "small town romance",
      "small-town romance",
      "village",
    ),
  },
  { asks: "Set in winter", fits: tag("winter", "snow", "snowed in") },
  { asks: "Set in summer", fits: tag("summer", "summer romance") },
  {
    asks: "Set in England",
    fits: tag("england", "london", "victorian england", "english countryside"),
  },
  {
    asks: "By the sea",
    fits: tag(
      "beach",
      "seaside",
      "coastal",
      "island",
      "sea",
      "ocean",
      "pirates",
    ),
  },
  {
    asks: "A holiday story",
    fits: tag(
      "holiday",
      "holidays",
      "christmas",
      "festive",
      "holiday romance",
      "christmas romance",
    ),
  },
  {
    asks: "Makes you laugh",
    fits: tag(
      "humor",
      "humour",
      "comedy",
      "funny",
      "romantic comedy",
      "romcom",
      "rom-com",
      "rom com",
      "satire",
      "witty",
    ),
  },
  { asks: "A cozy mystery", fits: tag("cozy mystery") },
  {
    asks: "A sleuth",
    fits: tag(
      "detective",
      "amateur detective",
      "amateur sleuth",
      "female detective",
      "female sleuth",
      "sleuth",
      "private investigator",
      "sherlock holmes",
    ),
  },
  { asks: "A serial killer", fits: tag("serial killer", "serial killers") },
  {
    asks: "A secret",
    fits: tag(
      "secrets",
      "secret identity",
      "family secrets",
      "hidden identity",
    ),
  },
  {
    asks: "A twist",
    fits: tag("twist", "twists", "twist ending", "plot twist", "plot twists"),
  },
  {
    asks: "Magic",
    fits: tag(
      "magic",
      "magical realism",
      "magical school",
      "witches",
      "witch",
      "wizards",
    ),
  },
  {
    asks: "Vampires or wolves",
    fits: tag(
      "vampires",
      "vampire",
      "werewolves",
      "werewolf",
      "shifters",
      "wolf shifters",
    ),
  },
  {
    asks: "Fairy tale",
    fits: tag(
      "fairy tale",
      "fairy tales",
      "fairy tale retelling",
      "fairytale",
      "retelling",
    ),
  },
  {
    asks: "Gods and myths",
    fits: tag("mythology", "greek mythology", "gods", "folklore", "myths"),
  },
  {
    asks: "Royalty",
    fits: tag(
      "royalty",
      "royal court",
      "royal romance",
      "kingdom",
      "kingdoms",
      "prince",
      "princess",
    ),
  },
  {
    asks: "The end of the world",
    fits: tag(
      "dystopian",
      "dystopia",
      "post-apocalyptic",
      "apocalyptic",
      "apocalypse",
    ),
  },
  { asks: "Coming of age", fits: tag("coming of age", "coming-of-age") },
  {
    asks: "A family drama",
    fits: tag("family drama", "family saga", "family", "sisters", "brothers"),
  },
  {
    asks: "Friends",
    fits: tag(
      "friendship",
      "best friends",
      "friends to lovers",
      "female friendship",
    ),
  },
  {
    asks: "Sports",
    fits: tag(
      "sports",
      "sports romance",
      "hockey",
      "hockey romance",
      "football",
      "baseball",
    ),
  },
  {
    asks: "Love at work",
    fits: tag("workplace romance", "office romance", "workplace"),
  },
  {
    asks: "Second chance",
    fits: tag("second chance", "second chances", "second chance romance"),
  },
  {
    asks: "A slow burn",
    fits: tag("slow burn", "slow burn romance", "slow-burn"),
  },
  {
    asks: "LGBTQ+",
    fits: tag(
      "lgbtq",
      "lgbtq+",
      "sapphic",
      "lesbian",
      "lesbian romance",
      "gay romance",
      "mm romance",
      "queer",
    ),
  },
  {
    asks: "Food",
    fits: either(
      genre("Food"),
      tag(
        "food",
        "bakery",
        "baking",
        "cafe",
        "culinary",
        "coffee shop",
        "cooking",
      ),
    ),
  },
  {
    asks: "An animal",
    fits: tag("animals", "dogs", "dog", "cats", "cat", "horses", "pets"),
  },
  { asks: "A long book", fits: length(LengthCategory.LONG) },
  {
    asks: "A short book",
    fits: length(LengthCategory.SHORT, LengthCategory.NOVELLA),
  },
  {
    asks: "An audiobook",
    fits: ({ formats }) => formats.includes(BookFormat.AUDIO),
  },
  {
    asks: "A printed book",
    fits: ({ formats }) => formats.includes(BookFormat.PHYSICAL),
  },
  { asks: "More than one format", fits: ({ formats }) => formats.length > 1 },
  { asks: "One-word title", fits: ({ title }) => wordsOf(title).length === 1 },
  { asks: "A long title", fits: ({ title }) => wordsOf(title).length >= 6 },
  {
    asks: "A number in the title",
    fits: ({ title }) =>
      /\p{N}/u.test(mainTitle(title)) || hasWord(title, NUMBERS),
  },
  { asks: "A color in the title", fits: ({ title }) => hasWord(title, COLORS) },
  { asks: "Two authors", fits: ({ authors }) => authors.length >= 2 },
  // Any book not read yet could be.
  {
    asks: "Read in a week",
    fits: ({ read }) =>
      read === null || (read.days !== null && read.days <= WEEK),
  },
  {
    asks: "A year on your TBR",
    fits: ({ daysOwned }) => daysOwned !== null && daysOwned >= YEAR,
  },
  { asks: "A reread", fits: ({ isReread }) => isReread },
  {
    asks: "Enemies to lovers",
    fits: either(trope("Enemies to Lovers"), tag("enemies to lovers", "rivals", "rivals to lovers")),
  },
  {
    asks: "Fake dating",
    fits: either(trope("Fake Relationship"), tag("fake relationship", "fake dating", "fake marriage", "fake engagement")),
  },
  {
    asks: "Forbidden love",
    fits: either(trope("Forbidden Love"), tag("forbidden love", "forbidden romance", "brother's best friend", "brothers best friend")),
  },
  { asks: "Fated mates", fits: either(trope("Fated Mates"), tag("fated mates", "soulmates")) },
  {
    asks: "Opposites attract",
    fits: either(trope("Grumpy/Sunshine"), tag("opposites attract", "grumpy/sunshine", "grumpy sunshine")),
  },
  {
    asks: "Stuck together",
    fits: either(trope("Forced Proximity"), tag("forced proximity", "roommates", "neighbors", "only one bed")),
  },
  {
    asks: "A marriage deal",
    fits: either(trope("Marriage of Convenience"), tag("marriage of convenience", "arranged marriage")),
  },
  { asks: "A love triangle", fits: either(trope("Love Triangle"), tag("love triangle")) },
  { asks: "First love", fits: either(trope("First Love"), tag("first love")) },
  { asks: "Found family", fits: either(trope("Found Family"), tag("found family")) },
  { asks: "The chosen one", fits: either(trope("The Chosen One"), tag("chosen one", "prophecy")) },
  { asks: "A quest", fits: either(trope("The Quest", "The Treasure Hunt"), tag("quest", "treasure hunt")) },
  { asks: "An adventure", fits: either(genre("Adventure", "Action"), tag("adventure", "action")) },
  { asks: "Dragons", fits: tag("dragons", "dragon", "dragon riders") },
  { asks: "Fae", fits: tag("fae", "fae court", "faerie", "faeries", "fairies", "fairy realm") },
  { asks: "Time travel", fits: either(trope("Time Travel"), tag("time travel")) },
  {
    asks: "In space",
    fits: either(trope("Space Travel", "First Contact"), tag("space", "space opera", "space travel", "aliens")),
  },
  { asks: "A rebellion", fits: either(trope("The Rebellion"), tag("rebellion", "revolution", "uprising")) },
  {
    asks: "War",
    fits: either(genre("War"), trope("War and Survival"), tag("war", "military", "post-war", "war and survival", "world war ii")),
  },
  {
    asks: "Survival",
    fits: either(trope("Post-Apocalyptic Survival", "The Final Survivor"), tag("survival", "shipwreck", "arena")),
  },
  { asks: "A spy", fits: tag("espionage", "spy", "spies", "assassin", "assassins") },
  {
    asks: "The police",
    fits: either(trope("The Grizzled Detective"), tag("police procedural", "police", "fbi")),
  },
  { asks: "A murder", fits: tag("murder", "murder mystery", "whodunit") },
  { asks: "Someone missing", fits: tag("missing person", "missing persons", "kidnapping", "disappearance") },
  { asks: "Revenge", fits: tag("revenge", "vengeance", "betrayal") },
  { asks: "High school", fits: tag("high school", "boarding school") },
  { asks: "College", fits: tag("college", "college romance", "university", "academia", "campus") },
  { asks: "A single parent", fits: tag("single dad", "single mom", "single parent", "single father", "single mother") },
  { asks: "An age gap", fits: tag("age gap", "age-gap") },
  { asks: "Someone rich", fits: tag("billionaire", "millionaire", "wealth", "high society") },
  { asks: "Set in New York", fits: tag("new york", "new york city", "manhattan", "brooklyn") },
  { asks: "Set in France", fits: tag("france", "paris", "provence") },
  { asks: "Set in Scotland", fits: tag("scotland", "scottish", "scottish highlands", "highlands") },
  { asks: "Set in autumn", fits: tag("autumn", "fall", "halloween") },
  { asks: "Cowboys", fits: tag("cowboy", "cowboys", "western", "western romance", "ranch", "texas", "frontier") },
  { asks: "About books", fits: tag("books", "library", "librarian", "bookshop", "bookstore", "book club", "writer") },
  {
    asks: "Someone famous",
    fits: tag("celebrity", "celebrities", "hollywood", "fame", "rock star", "rockstar", "music"),
  },
  {
    asks: "Short stories",
    fits: either(genre("Short Stories"), tag("short stories", "short story", "anthology")),
  },
  { asks: "From Brazil", fits: tag("brazilian literature", "brazilian", "brazil") },
  { asks: "A sequel", fits: tag("sequel", "second book", "book two") },
  { asks: "First in a series", fits: tag("series opener", "book one", "first in series", "first book") },
  { asks: "Starts with “The”", fits: ({ title }) => /^the\s/i.test(mainTitle(title)) },
  { asks: "Love in the title", fits: ({ title }) => hasWord(title, LOVE) },
  { asks: "Death in the title", fits: ({ title }) => hasWord(title, DEATH) },
  { asks: "Night in the title", fits: ({ title }) => hasWord(title, NIGHT) },
  { asks: "An ebook", fits: ({ formats }) => formats.includes(BookFormat.EBOOK) },
  {
    asks: "Read in three days",
    fits: ({ read }) =>
      read === null || (read.days !== null && read.days <= 3),
  },
  {
    asks: "Read right away",
    fits: ({ daysOwned }) => daysOwned !== null && daysOwned <= MONTH,
  },
];

const BY_NAME = new Map(PROMPTS.map((prompt) => [prompt.asks, prompt]));

export const fitsPrompt = (asks: string, book: ChallengeBook) =>
  BY_NAME.get(asks)?.fits(book) ?? false;

const promptsLeft = (used: readonly string[]) =>
  PROMPTS.filter(({ asks }) => !used.includes(asks));

// Whether a card can be made without these.
export const hasPromptsLeft = (used: readonly string[]) =>
  promptsLeft(used).length >= BINGO_PROMPTS;

// Whether a year with these challenges can have another bingo: once each card is
// full, while there are prompts for one more.
export function canStartBingo(
  challenges: readonly Readonly<
    Pick<ChallengeCard, "kind"> & { squares: readonly ChallengeSquare[] }
  >[],
) {
  const squares = challenges
    .filter(({ kind }) => kind === "BINGO")
    .flatMap((card) => card.squares);
  return (
    squares.every(({ read }) => read) &&
    hasPromptsLeft(squares.map(({ asks }) => asks))
  );
}

// A card's prompts, in the order of its squares, with none of the `used` ones. When too few are easy, hard ones
// make up for them.
export function dealPrompts(
  tbr: readonly ChallengeBook[],
  random: (below: number) => number,
  used: readonly string[] = [],
): string[] {
  const counted = pickSome(promptsLeft(used), PROMPTS.length, random)
    .map(({ asks, fits }) => ({ asks, books: tbr.filter(fits).length }))
    .sort((a, b) => a.books - b.books);
  const hardest = Math.max(
    HARDEST,
    counted.filter(({ books }) => books === 0).length,
  );
  const easy = pickSome(counted.slice(hardest), EASY, random);
  const hard = pickSome(
    counted.slice(0, hardest),
    BINGO_PROMPTS - easy.length,
    random,
  );
  return pickSome([...easy, ...hard], BINGO_PROMPTS, random).map(
    ({ asks }) => asks,
  );
}

// Whether these are a whole card, each prompt from the list and only once.
export const isBingoCard = (asks: readonly string[]) =>
  asks.length === BINGO_PROMPTS &&
  new Set(asks).size === BINGO_PROMPTS &&
  asks.every((one) => BY_NAME.has(one));

export const bingoSquares = (asks: readonly string[]) =>
  asks.map((one, index) => ({
    place: index + 1 < FREE_PLACE ? index + 1 : index + 2,
    asks: one,
  }));
