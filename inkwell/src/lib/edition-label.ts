import { LANGUAGE_NAMES } from "@/server/books/language.rules";
import type { BookEditionDetails, EditionSide } from "@/types/books.type";

const languageName = (code?: string) => (code ? (LANGUAGE_NAMES.get(code) ?? code) : "");

// What tells an edition from the others, for its line on the book's page.
export const editionLabel = ({ language, publisher, publishedYear, isbn13 }: Pick<BookEditionDetails, "language" | "publisher" | "publishedYear" | "isbn13">) =>
  [languageName(language), publisher, publishedYear, isbn13 && `ISBN ${isbn13}`].filter(Boolean).join(" · ");

const ROWS: [keyof EditionSide, string][] = [
  ["title", "Title"],
  ["subtitle", "Subtitle"],
  ["authors", "Authors"],
  ["language", "Language"],
  ["publisher", "Publisher"],
  ["publishedYear", "Published"],
  ["pageCount", "Pages"],
  ["isbn13", "ISBN"],
];

// The details that aren't the same on both sides, to compare two editions. The cover is
// shown apart.
export const editionChanges = (now: EditionSide, next: EditionSide) =>
  ROWS.filter(([field]) => now[field] !== next[field]).map(([field, label]) => {
    const shown = (side: EditionSide) => (field === "language" ? languageName(side.language) : side[field]);
    return { label, now: shown(now), next: shown(next) };
  });
