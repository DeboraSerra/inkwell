import { describe, expect, it } from "vitest";
import { fillDrawers, groupByPublisher } from "@/server/publishers/publishers.rules";

describe("groupByPublisher", () => {
  it("joins spellings under the one most used, most read first, and those unknown last", () => {
    const rows = groupByPublisher([null, null, null, null, "Rocco", "Penguin Publishing Group", "Penguin Books", "Penguin Books", "Avon Books"]);
    expect(rows).toEqual([{ name: "Penguin Books", count: 3 }, { name: "Avon Books", count: 1 }, { name: "Rocco", count: 1 }, { name: null, count: 4 }]);
  });

  it("takes the shortest of spellings used as much", () => {
    expect(groupByPublisher(["Bloomsbury Publishing", "Bloomsbury"])).toEqual([{ name: "Bloomsbury", count: 2 }]);
  });

  it("is empty without books", () => {
    expect(groupByPublisher([])).toEqual([]);
  });
});

describe("fillDrawers", () => {
  const presses = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `Press ${index}`, count: 1 }));
  const none = { name: null, count: 9 };

  it("gives each its own while they fit", () => {
    expect(fillDrawers([])).toEqual({ shown: [], others: [] });
    expect(fillDrawers([...presses(17), none])).toEqual({ shown: [...presses(17), none], others: [] });
  });

  it("leaves the last one for the others, losing none", () => {
    expect(fillDrawers(presses(19))).toEqual({ shown: presses(17), others: presses(19).slice(17) });
    expect(fillDrawers([...presses(18), none])).toEqual({ shown: [...presses(16), none], others: presses(18).slice(16) });
  });
});
