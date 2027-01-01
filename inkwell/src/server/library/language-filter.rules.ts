import { LANGUAGE_NAMES } from "@/server/books/language.rules";
import type { LanguageRow } from "@/types/library.type";

// The languages in the reader's library, by name, then "none" when a book has no language in
// any edition. A book with several editions counts for each (F9).
export function languagesInUse(rows: readonly LanguageRow[]): string[] {
  const used = new Set<string>();
  for (const { book, editions } of rows) {
    const languages = editions.length > 0 ? editions.map((edition) => edition.language ?? edition.book.language) : [book.language];
    const known = languages.filter((language) => language !== null);
    for (const language of known.length > 0 ? known : ["none"]) used.add(language);
  }
  const names = [...used].filter((code) => LANGUAGE_NAMES.has(code));
  names.sort((a, b) => (LANGUAGE_NAMES.get(a) ?? "").localeCompare(LANGUAGE_NAMES.get(b) ?? ""));
  return used.has("none") ? [...names, "none"] : names;
}
