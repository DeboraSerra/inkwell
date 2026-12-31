import { describe, expect, it } from "vitest";
import { fillDrawers } from "@/lib/drawers";

describe("fillDrawers", () => {
  const presses = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `Press ${index}`, count: 1, finished: [] }));
  const none = { name: null, count: 9, finished: [] };

  it("gives each its own while they fit", () => {
    expect(fillDrawers([])).toEqual({ shown: [], others: [] });
    expect(fillDrawers([...presses(17), none])).toEqual({ shown: [...presses(17), none], others: [] });
  });

  it("leaves the last one for the others, losing none", () => {
    expect(fillDrawers(presses(19))).toEqual({ shown: presses(17), others: presses(19).slice(17) });
    expect(fillDrawers([...presses(18), none])).toEqual({ shown: [...presses(16), none], others: presses(18).slice(16) });
  });
});
