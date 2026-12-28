import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReadingTracker } from "@/components/pages/journal/reading/ReadingTracker";
import type { TrackerDay } from "@/types/journal.type";
import { expectAccessible } from "../../../a11y";

const dune = { id: "a", title: "Dune", percent: 20 };
const days: TrackerDay[] = [
  { day: "2026-01-01", percent: null, books: [{ ...dune, percent: null }] },
  { day: "2026-03-05", percent: 50, books: [{ id: "b", title: "Emma", percent: 30 }, dune] },
  { day: "2026-12-31", percent: 130, books: [{ ...dune, percent: 130 }] },
];
const square = (name: RegExp) => screen.getByRole("button", { name });

describe("ReadingTracker", () => {
  it("has a square for each day, blacks out those that don't exist, and is darker the more was read", async () => {
    render(<ReadingTracker year={2026} days={days} />);
    expect(screen.getAllByRole("row")).toHaveLength(32);
    // February's three, and the 31st of four months.
    expect(screen.getAllByRole("cell", { name: "No such day" })).toHaveLength(7);
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect([...square(/^January 1\./).classList]).toContain("bg-read-1");
    expect([...square(/^March 5/).classList]).toContain("bg-read-5");
    expect([...square(/^December 31/).classList]).toContain("bg-read-10");
    const key = within(screen.getByRole("list", { name: "How much was read" })).getAllByRole("listitem");
    expect(key.map((item) => item.textContent)).toEqual(["<10%", "10–20%", "21–30%", "31–40%", "41–50%", "51–60%", "61–70%", "71–80%", "81–90%", "91–100%"]);
    await expectAccessible();
  });

  it("says how much of each book was read, in one popup for all the squares", async () => {
    render(<ReadingTracker year={2026} days={days} />);
    fireEvent.click(square(/^March 5/));
    const popup = within(await screen.findByRole("dialog", { name: "March 5: 50% in all" }));
    expect(popup.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Emma30%", "Dune20%"]);
    await expectAccessible();
    fireEvent.click(square(/^January 1\./));
    expect(within(await screen.findByRole("dialog", { name: "January 1" })).getByRole("listitem").textContent).toBe("Duneno progress noted");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("is one stop for the keyboard, on the latest day, moved with the arrows", () => {
    render(<ReadingTracker year={2026} days={days} />);
    const stops = () => screen.getAllByRole("button").filter((button) => button.tabIndex === 0);
    expect(stops()).toEqual([square(/^December 31/)]);
    stops()[0].focus();
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(square(/^March 5/));
    expect(stops()).toEqual([square(/^March 5/)]);
    fireEvent.keyDown(document.activeElement as Element, { key: "Home" });
    expect(document.activeElement).toBe(square(/^January 1\./));
  });

  it("is an empty grid in a year with nothing read", async () => {
    render(<ReadingTracker year={2028} days={[]} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("cell", { name: "No such day" })).toHaveLength(6);
    await expectAccessible();
  });
});
