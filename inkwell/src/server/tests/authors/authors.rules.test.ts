import { expect, it } from "vitest";
import { groupByAuthor } from "@/server/authors/authors.rules";

const books = (...authors: string[][]) => authors.map((names, index) => ({ id: `b${index}`, title: `Book ${index}`, coverUrl: null, authors: names }));
const counts = (...authors: string[][]) => groupByAuthor(books(...authors), []).map(({ name, count }) => [name, count]);

it("counts each author's reads, however their name is written, most read first", () => {
  expect(counts(["J. R. R. Tolkien"], ["Tolkien, J.R.R."], ["J. R. R. Tolkien"], ["Terry Pratchett", "Neil Gaiman"], ["Neil Gaiman"], ["Ann Lee"])).toEqual([
    ["J. R. R. Tolkien", 3],
    ["Neil Gaiman", 2],
    ["Ann Lee", 1],
    ["Terry Pratchett", 1],
  ]);
});

it("counts a reread again but lists it once", () => {
  const [read] = books(["Ann Lee"]);
  expect(groupByAuthor([read, read], [])).toEqual([{ name: "Ann Lee", count: 2, finished: [{ id: "b0", title: "Book 0", coverUrl: null, times: 2 }], tbr: [] }]);
});

it("has the books on the TBR of the authors read, and no author who's only there", () => {
  const [first, second] = books(["Läckberg, Camilla"], ["P. C. Cast"]);
  expect(groupByAuthor(books(["Camilla Läckberg"]), [first, second])).toEqual([
    { name: "Camilla Läckberg", count: 1, finished: [{ id: "b0", title: "Book 0", coverUrl: null }], tbr: [{ id: "b0", title: "Book 0", coverUrl: null }] },
  ]);
});

it("counts a book once for an author it names twice, and leaves out what isn't a name", () => {
  expect(counts(["Ann Lee", "Lee, Ann"], ["Unknown"], [""], [], ["Someone and ".repeat(10)])).toEqual([["Lee, Ann", 1]]);
  expect(counts()).toEqual([]);
});
