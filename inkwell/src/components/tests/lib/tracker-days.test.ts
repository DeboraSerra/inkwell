import { describe, expect, it } from "vitest";
import { dayAfterKey, dayLabel } from "@/lib/tracker-days";

const day = (name: string) => ({ day: name, percent: 5, books: [] });
const days = ["2026-01-03", "2026-01-20", "2026-03-04", "2026-03-19", "2026-04-01"].map(day);

describe("dayAfterKey", () => {
  it.each([
    ["ArrowDown", "2026-01-20", "2026-03-04"],
    ["ArrowDown", "2026-04-01", "2026-04-01"],
    ["ArrowUp", "2026-01-20", "2026-01-03"],
    ["ArrowUp", "2026-01-03", "2026-01-03"],
    // The nearest day of the next month with any.
    ["ArrowRight", "2026-01-20", "2026-03-19"],
    ["ArrowRight", "2026-04-01", "2026-04-01"],
    ["ArrowLeft", "2026-04-01", "2026-03-04"],
    ["ArrowLeft", "2026-03-19", "2026-01-20"],
    ["Home", "2026-03-19", "2026-01-03"],
    ["End", "2026-03-19", "2026-04-01"],
    ["Enter", "2026-03-19", undefined],
  ])("%s from %s goes to %s", (key, from, to) => {
    expect(dayAfterKey(days, from, key)).toBe(to);
  });
});

it("dayLabel says how much of each book", () => {
  const dune = { id: "a", title: "Dune", percent: 20 };
  expect(dayLabel({ day: "2026-03-05", percent: 20, books: [dune] }, null)).toBe("March 5. Dune, 20%");
  expect(dayLabel({ day: "2026-03-05", percent: 20, books: [dune, { id: "b", title: "Emma", percent: 0 }] }, 21)).toBe("March 5: 20% in all. Dune, 20%; Emma, less than 1%");
  expect(dayLabel({ day: "2026-03-05", percent: null, books: [{ ...dune, percent: null }] }, 1)).toBe("March 5. Dune, not tracked");
  expect(dayLabel({ day: "2026-03-05", percent: 20, books: [dune] }, 20)).toBe("March 5. Dune, 20%. Goal reached");
});
