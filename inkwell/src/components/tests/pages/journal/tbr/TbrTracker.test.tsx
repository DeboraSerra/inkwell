import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TbrTracker } from "@/components/pages/journal/tbr/TbrTracker";
import type { TbrMonth, TbrYear } from "@/types/tbr.type";
import { expectAccessible } from "../../../a11y";

const month = (initial: number, added: number, removed: number): TbrMonth => ({ initial, added, removed, total: initial + added - removed });
const yearOf = (months: (TbrMonth | null)[], isCurrent = true, began: string | null = "2026-12"): TbrYear => ({
  began,
  isCurrent,
  months: Array.from({ length: 12 }, (_, index) => months[index] ?? null),
});
const cells = (name: string) => within(screen.getByRole("row", { name: new RegExp(`^${name}`) })).getAllByRole("cell").map((cell) => cell.textContent);

describe("TbrTracker", () => {
  it("has a row for every month, with those to come left empty", async () => {
    render(<TbrTracker year={2027} tbr={yearOf([month(1298, 14, 9), month(1303, 0, 3)])} />);
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Month", "Initial", "Added", "Removed", "Total"]);
    expect(screen.getAllByRole("rowheader")).toHaveLength(12);
    expect(cells("January")).toEqual(["1298", "14", "9", "1303"]);
    expect(cells("February")).toEqual(["1303", "0", "3", "1300"]);
    expect(cells("March")).toEqual(["", "", "", ""]);
    expect(screen.getByText("In 2027, so far: 14 added, 12 removed.")).toBeTruthy();
    await expectAccessible();
  });

  const december = [...Array(11).fill(null), month(5, 1, 0)];
  it.each([
    ["the year the recording began", 2026, yearOf(december), "Since December, so far: 1 added, 0 removed."],
    ["that year, once over", 2026, yearOf(december, false), "Since December: 1 added, 0 removed."],
    ["a whole past year", 2027, yearOf(Array(12).fill(month(5, 1, 1)), false), "In 2027: 12 added, 12 removed."],
    ["a year before it", 2025, yearOf([], false), "Your TBR wasn't recorded yet."],
    ["a year to come", 2027, yearOf([], false), "This year hasn't started yet."],
    ["no TBR at all", 2026, yearOf([], true, null), "Nothing has been on your TBR yet."],
  ])("says what the numbers are of: %s", (_name, year, tbr, text) => {
    render(<TbrTracker year={year} tbr={tbr} />);
    expect(screen.getByText(text)).toBeTruthy();
  });
});
