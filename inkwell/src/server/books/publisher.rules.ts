import type { CatalogPublisher } from "@/types/books.type";

// A book's publisher, and which spellings of one are the same (F27). Pure functions.

// Who reprints or records old books, or stands for no publisher: only a likely one when
// nobody else is.
const REPRINTS = /independently published|createspace|librivox|lulu/i;
export const isLikelyReprint = (name: string) => REPRINTS.test(name);

const COMPANY = "inc|incorporated|ltd|limited|ltda|llc|llp|plc|corp|corporation|gmbh|sa";
const COMPANY_END = new RegExp(String.raw`[,\s]+(?:${COMPANY})\.?$`, "i");

// Without what isn't its name: whose imprint it is, a note in brackets, or the kind of
// company. "Holt & Company, Henry" is turned around.
export function tidyPublisher(name: string) {
  const [imprint] = name.split(/,?\san imprint of\s/i);
  const plain = imprint.replaceAll(/\([^()]*\)/g, " ").replaceAll(/\s+/g, " ").trim().replace(COMPANY_END, "");
  const [last, first, ...rest] = plain.split(", ");
  const isInverted = first && rest.length === 0 && !first.includes(" ") && /\s(?:&|and)\s(?:co|company|sons)\.?$/i.test(last);
  return (isInverted ? `${first} ${last}` : plain) || name.trim();
}

// Words that say what a company does or where, not which one it is.
const FIRST_WORDS = new Set(["the", "editora", "editorial", "edicoes", "ediciones", "editions", "livraria", "verlag"]);
const LAST_WORDS = new Set([
  ...COMPANY.split("|"),
  ...["and", "co", "company", "group", "publishing", "publishers", "publisher", "publications", "books", "book", "press", "editora", "editorial", "edicoes", "ediciones", "editions", "verlag"],
  ...["usa", "us", "uk", "canada", "australia", "india", "newzealand"],
]);

// Without the words around it that aren't its name.
function nameWords(name: string) {
  const words = tidyPublisher(name)
    .normalize("NFKD")
    .replaceAll(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replaceAll("&", " and ")
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .replaceAll("new zealand", "newzealand")
    .trim()
    .split(" ");
  while (words.length > 1 && LAST_WORDS.has(words[words.length - 1])) words.pop();
  while (words.length > 1 && FIRST_WORDS.has(words[0])) words.shift();
  return words;
}

// The same for "Penguin", "Penguin Books Ltd" and "Penguin Publishing Group", but not for an
// imprint with a name of its own, such as "Penguin Classics".
export const publisherKey = (name: string) => nameWords(name).join("");

const anyOrder = (name: string) => nameWords(name).sort((a, b) => a.localeCompare(b, "en")).join("");

// Whether it's only an author's name, in any order or as "… Publishing", as providers have
// for books their authors published. It isn't shown as a publisher (asked by the user).
export const isAuthorsName = (publisher: string, authors: readonly string[]) => authors.some((author) => anyOrder(author) === anyOrder(publisher));

// The first of these that's a publisher.
export const firstPublisher = (names: readonly (string | null | undefined)[], authors: readonly string[]) =>
  names.find((name) => name && !isAuthorsName(name, authors)) ?? null;

// The reader's own first, whatever it is, then the edition's, then a likely one.
export const shownPublisher = (own: string | null, { publisher, guessedPublisher, authors }: CatalogPublisher) =>
  own || firstPublisher([publisher, guessedPublisher], authors);
