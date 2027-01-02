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

const rated = (...reads: [string[], (number | null)?][]) => reads.map(([authors, rating], index) => ({ id: `b${index}`, title: `Book ${index}`, coverUrl: null, authors, rating }));
const order = (...reads: [string[], (number | null)?][]) => groupByAuthor(rated(...reads), []).map(({ name }) => name);

it("orders those with as many reads by their average rating, over their best one, then by name", () => {
  expect(order([["Ann"], 10], [["Ann"], 4], [["Bea"], 8], [["Bea"], 8], [["Cleo"], 10])).toEqual(["Bea", "Ann", "Cleo"]);
  expect(order([["Cleo"], 7], [["Bea"], 7], [["Ann"], 1])).toEqual(["Bea", "Cleo", "Ann"]);
});

it("averages only the reads rated, and puts those with none after", () => {
  expect(order([["Ann"], null], [["Ann"]], [["Bea"], 1], [["Bea"], 1], [["Cleo"], 6], [["Cleo"], null])).toEqual(["Cleo", "Bea", "Ann"]);
});

it("counts each rating of a reread, and a shared book for both its authors", () => {
  const [first, again, other, second] = rated([["Zoe"], 10], [["Zoe"], 6], [["Ann"], 7], [["Ann"], 8]);
  expect(groupByAuthor([first, { ...again, id: first.id }, other, second], []).map(({ name }) => name)).toEqual(["Zoe", "Ann"]);
  expect(order([["Zoe", "Yan"], 9], [["Ann"], 5])).toEqual(["Yan", "Zoe", "Ann"]);
});

it("keeps the ratings out of the drawers", () => {
  expect(groupByAuthor(rated([["Ann"], 9]), [])).toEqual([{ name: "Ann", count: 1, finished: [{ id: "b0", title: "Book 0", coverUrl: null }], tbr: [] }]);
});

it("has a reread's last read, whose review it opens", () => {
  const [read] = books(["Ann Lee"]);
  expect(groupByAuthor([{ ...read, readId: "first" }, { ...read, readId: "again" }], [])[0].finished).toEqual([{ id: "b0", title: "Book 0", coverUrl: null, readId: "again", times: 2 }]);
});
