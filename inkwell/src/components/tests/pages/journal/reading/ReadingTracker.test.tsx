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
    render(<ReadingTracker year={2026} days={days} goal={null} />);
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
    render(<ReadingTracker year={2026} days={days} goal={null} />);
    fireEvent.click(square(/^March 5/));
    const popup = within(await screen.findByRole("dialog", { name: "March 5: 50% in all" }));
    expect(popup.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Emma30%", "Dune20%"]);
    await expectAccessible();
    fireEvent.click(square(/^January 1\./));
    expect(within(await screen.findByRole("dialog", { name: "January 1" })).getByRole("listitem").textContent).toBe("Dunenot tracked");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("is one stop for the keyboard, on the latest day, moved with the arrows", () => {
    render(<ReadingTracker year={2026} days={days} goal={null} />);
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
    render(<ReadingTracker year={2028} days={[]} goal={null} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("cell", { name: "No such day" })).toHaveLength(6);
    await expectAccessible();
  });

  describe("with a daily goal", () => {
    const dots = () => document.querySelectorAll("td .rounded-full");

    it("has a dot on the days that reached it, one right on it too, and says so", async () => {
      render(<ReadingTracker year={2026} days={days} goal={50} />);
      expect(dots()).toHaveLength(2);
      expect(screen.getByText("Daily goal").textContent).toBe("Daily goal 50%");
      expect(screen.getByText("Goal reached on").textContent).toBe("Goal reached on 2 days");
      for (const name of [/^March 5.*Goal reached$/, /^December 31.*Goal reached$/]) expect(square(name).querySelector(".rounded-full")).toBeTruthy();
      expect(square(/^January 1\./).getAttribute("aria-label")).toBe("January 1. Dune, not tracked");
      expect(within(screen.getByRole("list", { name: "How much was read" })).getAllByRole("listitem").at(-1)?.textContent).toBe("Goal reached");
      fireEvent.click(square(/^March 5/));
      expect(await screen.findByText("Reached the daily goal of 50%")).toBeTruthy();
      await expectAccessible();
      fireEvent.click(square(/^January 1\./));
      await screen.findByRole("dialog", { name: "January 1" });
      expect(screen.queryByText(/daily goal/)).toBeNull();
    });

    it("has none when no day reaches it, and still says what the dot is", async () => {
      render(<ReadingTracker year={2026} days={days.slice(0, 2)} goal={51} />);
      expect(dots()).toHaveLength(0);
      expect(screen.getByText("Goal reached")).toBeTruthy();
      expect(screen.getByText("Goal reached on").textContent).toBe("Goal reached on 0 days");
      fireEvent.click(square(/^March 5/));
      expect(await screen.findByText("Below the daily goal of 51%")).toBeTruthy();
    });

    it("counts a single day as one", () => {
      render(<ReadingTracker year={2026} days={days} goal={51} />);
      expect(screen.getByText("Goal reached on").textContent).toBe("Goal reached on 1 day");
    });

    it("says nothing about it in a year without one", async () => {
      render(<ReadingTracker year={2026} days={days} goal={null} />);
      fireEvent.click(square(/^March 5/));
      await screen.findByRole("dialog");
      expect(screen.queryByText(/goal/i)).toBeNull();
      expect(dots()).toHaveLength(0);
    });
  });
});
