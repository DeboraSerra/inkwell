import { describe, expect, it } from "vitest";
import { matchesBook } from "@/lib/book-search";

const book = (title: string, ...authors: string[]) => ({ title, authors });

describe("matchesBook", () => {
  it.each([
    ["jrr tolkien", book("The Hobbit", "J. R. R. Tolkien")],
    ["J. R. R. Tolkien", book("The Hobbit", "J.R.R. Tolkien")],
    ["garcia marquez", book("Cien años de soledad", "Gabriel García Márquez")],
    ["sarah maas", book("A Court of Mist and Fury", "Sarah J. Maas")],
    ["maas, sarah", book("A Court of Mist and Fury", "Sarah J. Maas")],
    ["maas court", book("A Court of Mist and Fury", "Sarah J. Maas")],
    ["philosophers", book("The Philosopher’s Stone", "J. K. Rowling")],
    ["bbit", book("The Hobbit", "J. R. R. Tolkien")],
    ["  ", book("The Hobbit")],
    ["戦争", book("戦争と平和")],
    ["?", book("Who?")],
  ])("finds with %j", (query, found) => {
    expect(matchesBook(found, query)).toBe(true);
  });

  it.each(["dune", "tolkien dune", "?"])("doesn't find with %j", (query) => {
    expect(matchesBook(book("The Hobbit", "J. R. R. Tolkien"), query)).toBe(false);
  });
});
