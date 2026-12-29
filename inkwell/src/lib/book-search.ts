import type { ListedBook } from "@/types/books.type";

// Lower case and without accents or punctuation: "J.K. Rowling" is "j k rowling".
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const joined = (words: string) => words.replaceAll(" ", "");

// Whether a book's title or authors match a search, however they're written: part
// of either ("JRR Tolkien" finds "J. R. R. Tolkien"), or words that start theirs
// in any order ("sarah maas" finds "Sarah J. Maas").
export function matchesBook({ title, authors }: Pick<ListedBook, "title" | "authors">, query: string): boolean {
  const search = wordsOf(query);
  // Nothing but punctuation finds only what has it.
  if (!search) return !query.trim() || title.includes(query.trim());
  const texts = [title, ...authors].map(wordsOf);
  if (texts.some((text) => joined(text).includes(joined(search)))) return true;
  const words = texts.flatMap((text) => text.split(" "));
  return search.split(" ").every((part) => words.some((word) => word.startsWith(part)));
}
