import { describe, expect, it } from "vitest";
import { groupByPublisher } from "@/server/publishers/publishers.rules";

const reads = (...publishers: (string | null)[]) => publishers.map((publisher, index) => ({ id: `b${index}`, title: `Book ${index}`, coverUrl: null, publisher }));
const counts = (...publishers: (string | null)[]) => groupByPublisher(reads(...publishers)).map(({ name, count }) => [name, count]);

describe("groupByPublisher", () => {
  it("joins spellings under the one most used, most read first, and those unknown last", () => {
    expect(counts(null, null, null, null, "Rocco", "Penguin Publishing Group", "Penguin Books", "Penguin Books", "Avon Books")).toEqual([["Penguin Books", 3], ["Avon Books", 1], ["Rocco", 1], [null, 4]]);
  });

  it("takes the shortest of spellings used as much", () => {
    expect(counts("Bloomsbury Publishing", "Bloomsbury")).toEqual([["Bloomsbury", 2]]);
  });

  it("lists the books by title, a reread one once", () => {
    const read = (id: string, title: string) => ({ id, title, coverUrl: null, publisher: "Tor" });
    expect(groupByPublisher([read("b2", "Emma"), read("b1", "Dune"), read("b2", "Emma")])).toEqual([
      { name: "Tor", count: 3, finished: [{ id: "b1", title: "Dune", coverUrl: null }, { id: "b2", title: "Emma", coverUrl: null, times: 2 }] },
    ]);
  });

  it("is empty without books", () => {
    expect(groupByPublisher([])).toEqual([]);
  });
});
