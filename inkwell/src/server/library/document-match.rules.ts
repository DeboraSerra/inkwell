import { dedupeKey, normalizeAuthor, normalizeAuthorName, normalizeTitle } from "@/server/books/dedupe";
import type { DocumentMatches, MatchedDocument } from "@/types/library.type";

// Enough for the reader to pick from; more means the title is too common.
const MAX_CLOSE = 5;

// What a file name adds around a title, besides the author.
const FILE_WORDS = ["by", "pdf", "epub", "mobi", "azw", "azw3", "doc", "docx", "txt"];

// What follows an apostrophe, which normalizing turns into a space: "doesn't"
// is "doesn t". File names drop the apostrophe or spell it as its HTML code:
// "Doesnt", "Doesn_39_t".
const AFTER_APOSTROPHE = new Set(["t", "s", "d", "m", "ll", "re", "ve"]);
const APOSTROPHE_CODE = "39";

// A normalized title with those words written the given way.
function writeApostrophes(title: string, apostrophe: string) {
  const words: string[] = [];
  for (const word of title.split(" ")) {
    const hasCode = words.length > 1 && words.at(-1) === APOSTROPHE_CODE;
    const before = words.at(hasCode ? -2 : -1);
    if (before && AFTER_APOSTROPHE.has(word)) words.splice(hasCode ? -2 : -1, 2, `${before}${apostrophe}${word}`);
    else words.push(word);
  }
  return words.join(" ");
}

// Every way a document's dedupe key can hold a title.
export function titleSpellings(title: string) {
  const normalized = normalizeTitle(title);
  return [...new Set(["", " ", ` ${APOSTROPHE_CODE} `].map((apostrophe) => writeApostrophes(normalized, apostrophe)))];
}

const plainTitle = (title: string) => writeApostrophes(normalizeTitle(title), "");

// The title with its subtitle, which a dedupe key leaves out: "The
// Bridgertons: Happily Ever After" is "bridgertons happily ever after".
const fullTitle = (title: string, subtitle = "") => plainTitle(`${title} ${subtitle}`.replaceAll(":", " "));
const hasWords = (text: string, words: string) => ` ${text} `.includes(` ${words} `);

// Whether a document's title has only expected words around the book's. File
// names also add numbers, of the series ("1_-_Twilight_-_Stephenie_Meyer") or
// of a copy ("Twilight-Stephenie-Meyer-1"), but one right after the title can
// be another book: "Dune 2".
function hasOnlyBeside(text: string, title: string, expected: ReadonlySet<string>) {
  const padded = ` ${text} `;
  const start = padded.indexOf(` ${title} `);
  const before = padded.slice(0, start).split(" ").filter(Boolean);
  const [next, ...rest] = padded.slice(start + title.length + 2).split(" ").filter(Boolean);
  const isExpected = (word: string) => expected.has(word) || /^\d+$/.test(word);
  return [...before, ...rest].every(isExpected) && (next === undefined || expected.has(next));
}

// Which of the reader's own documents are this book (8.3b). Perfect: the same
// title and authors' surnames, used without asking. Close, which the reader
// confirms, since a document's author is often wrong and its title is often a
// file name ("Fourth Wing - Rebecca Yarros"):
// - documents holding the title with its subtitle, and then only those;
// - else the same title, or one holding it. A title that may just name a
//   series (one word, or one with a subtitle) must have nothing else beside it
//   but the author and a file's numbers, or every book of the series would match.
export function matchDocuments<T extends MatchedDocument>(
  book: { title: string; subtitle?: string; authors: string[] },
  documents: readonly T[],
): DocumentMatches<T> {
  const title = plainTitle(book.title);
  if (!title) return { close: [] };
  const full = fullTitle(book.title, book.subtitle);
  const hasSubtitle = full !== title;
  const key = dedupeKey(book.title, book.authors);

  // Two different subtitles can be two books of one series.
  const sameSubtitle = ({ book: doc }: T) => {
    const docFull = fullTitle(doc.title);
    return !hasSubtitle || docFull === plainTitle(doc.title) || docFull === full;
  };
  // With no author known on either side the keys match on the title alone,
  // which is only close.
  const perfect = book.authors.some(normalizeAuthor)
    ? documents.find((doc) => doc.book.dedupeKey === key && sameSubtitle(doc))
    : undefined;
  if (perfect) return { perfect, close: [] };

  if (hasSubtitle) {
    const withSubtitle = documents.filter(({ book: doc }) => hasWords(fullTitle(doc.title), full));
    if (withSubtitle.length > 0) return { close: withSubtitle.slice(0, MAX_CLOSE) };
  }

  const beside = new Set([
    ...title.split(" "),
    ...book.authors.flatMap((author) => normalizeAuthorName(author).split(" ")),
    ...FILE_WORDS,
  ]);
  const mayNameSeries = hasSubtitle || !title.includes(" ");
  const isClose = ({ book: doc }: T) => {
    if (plainTitle(doc.title) === title) return true;
    const docFull = fullTitle(doc.title);
    if (!hasWords(docFull, title)) return false;
    return !mayNameSeries || hasOnlyBeside(docFull, title, beside);
  };
  return { close: documents.filter(isClose).slice(0, MAX_CLOSE) };
}
