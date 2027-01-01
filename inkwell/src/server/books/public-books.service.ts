import "server-only";
import { randomInt } from "node:crypto";
import { pickSome } from "@/server/challenges/pick.rules";
import { firstTopic } from "@/server/library/book-topics.rules";
import type { PublicBook } from "@/types/welcome.type";
import { mainTitle, normalizeTitle } from "./dedupe";
import * as publicBookModel from "./public-book.model";
import { plainSynopsis } from "./text";

// As many as a computer's shelves have places for (lib/bookshelves.ts).
const PUBLIC_BOOKS = 56;
const TAGS = 6;

// Some of the shared catalog, picked at random, for the public home page (F32). It has no
// user: it never says who has a book.
export async function getPublicBooks(random: (below: number) => number = randomInt): Promise<PublicBook[]> {
  const all = await publicBookModel.listPublicBookTitles();
  const shuffled = pickSome(all, all.length, random);
  // The catalog can have a book more than once, one for each edition.
  const byTitle = new Map(shuffled.map(({ id, title }) => [normalizeTitle(title), id]));
  const picked = [...byTitle.values()].slice(0, PUBLIC_BOOKS);
  const found = new Map((await publicBookModel.findPublicBooks(picked)).map((book) => [book.id, book]));
  return picked.flatMap((id) => {
    const book = found.get(id);
    if (!book) return [];
    const { title, lengthCategory, tags, genres, tropes, description, ...rest } = book;
    return [
      {
        ...rest,
        title: mainTitle(title) || title,
        length: lengthCategory,
        genre: firstTopic(genres.map((row) => ({ ...row, name: row.genre.name }))),
        trope: firstTopic(tropes.map((row) => ({ ...row, name: row.trope.name }))),
        tags: tags.slice(0, TAGS),
        description: description && plainSynopsis(description),
      },
    ];
  });
}
