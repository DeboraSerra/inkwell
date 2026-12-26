import { dedupeKey, normalizeAuthor, normalizeAuthorName, normalizeTitle } from "@/server/books/dedupe";
import type { DocumentMatches, MatchedDocument } from "@/types/library.type";

// Enough for the reader to pick from; more means the title is too common.
const MAX_CLOSE = 5;

// What a file name adds around a title, besides the author.
const FILE_WORDS = ["by", "pdf", "epub", "mobi", "azw", "azw3", "doc", "docx", "txt"];

// The title with its subtitle, which a dedupe key leaves out: "The
// Bridgertons: Happily Ever After" is "bridgertons happily ever after".
const fullTitle = (title: string, subtitle = "") => normalizeTitle(`${title} ${subtitle}`.replaceAll(":", " "));
const hasWords = (text: string, words: string) => ` ${text} `.includes(` ${words} `);

// Which of the reader's own documents are this book (8.3b). Perfect: the same
// title and authors' surnames, used without asking. Close, which the reader
// confirms, since a document's author is often wrong and its title is often a
// file name ("Fourth Wing - Rebecca Yarros"):
// - documents holding the title with its subtitle, and then only those;
// - else the same title, or one holding it. A title that may just name a
//   series (one word, or one with a subtitle) must have nothing else beside it
//   but the author, or every book of the series would match.
export function matchDocuments<T extends MatchedDocument>(
  book: { title: string; subtitle?: string; authors: string[] },
  documents: readonly T[],
): DocumentMatches<T> {
  const title = normalizeTitle(book.title);
  if (!title) return { close: [] };
  const full = fullTitle(book.title, book.subtitle);
  const hasSubtitle = full !== title;
  const key = dedupeKey(book.title, book.authors);

  // Two different subtitles can be two books of one series.
  const sameSubtitle = ({ book: doc }: T) => {
    const docFull = fullTitle(doc.title);
    return !hasSubtitle || docFull === normalizeTitle(doc.title) || docFull === full;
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
    if (normalizeTitle(doc.title) === title) return true;
    const docFull = fullTitle(doc.title);
    if (!hasWords(docFull, title)) return false;
    return !mayNameSeries || docFull.split(" ").every((word) => beside.has(word));
  };
  return { close: documents.filter(isClose).slice(0, MAX_CLOSE) };
}
