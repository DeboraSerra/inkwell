import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BooksByGenre, BooksByGenreSkeleton } from "@/components/pages/dashboard/BooksByGenre";
import { requireUser } from "@/server/auth/auth.guard";
import { getGenreBreakdown } from "@/server/stats/stats.service";
import type { GenreBreakdown } from "@/types/stats.type";
import { currentYear } from "@/server/goals/goal.rules";
import { expectAccessible } from "../../a11y";

const YEAR = currentYear();

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getGenreBreakdown: vi.fn() }));

const show = async (breakdown: GenreBreakdown) => {
  vi.mocked(getGenreBreakdown).mockResolvedValue(breakdown);
  render(await BooksByGenre({ year: YEAR, className: "col-span-6" }));
};
const chart = () => within(screen.getByRole("region", { name: "Most read genres" }));
const items = () => chart().getAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  // jsdom has no layout, and the chart draws nothing at 0 by 0.
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(160);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(160);
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("BooksByGenre", () => {
  it("names the most read genre and lists each", async () => {
    await show({
      finished: 7,
      parts: [
        { genre: "Romance", count: 4 },
        { genre: "Thriller", count: 1 },
        { genre: null, count: 2 },
      ],
    });
    expect(getGenreBreakdown).toHaveBeenCalledWith("user-1", YEAR);
    expect(chart().getByText("so far this year").parentElement?.textContent).toBe("Romanceso far this year");
    expect(items()).toEqual(["Romance", "Thriller", "Other"]);
    const arcs = [...document.querySelectorAll(".recharts-pie-sector path")];
    expect(arcs.map((arc) => arc.getAttribute("fill"))).toEqual([
      "var(--color-anzac-600)",
      "var(--foreground)",
      "var(--chart-5)",
    ]);
    await expectAccessible();
  });

  it("names none when no finished book has a genre", async () => {
    await show({ finished: 2, parts: [{ genre: null, count: 2 }] });
    expect(chart().getByText("so far this year").parentElement?.textContent).toBe("so far this year");
    expect(items()).toEqual(["Other"]);
  });

  it("says when nothing was finished this year", async () => {
    await show({ finished: 0, parts: [] });
    expect(chart().getByText("No books finished this year yet.")).toBeTruthy();
    expect(chart().queryByRole("list")).toBeNull();
    await expectAccessible();
  });

  it("has a skeleton in the same place", () => {
    render(<BooksByGenreSkeleton className='col-span-6' />);
    expect(screen.getByRole("region", { name: "Most read genres" }).className).toContain("col-span-6");
  });

  it("names a past year", async () => {
    vi.mocked(getGenreBreakdown).mockResolvedValue({ finished: 0, parts: [] });
    render(await BooksByGenre({ year: YEAR - 1 }));
    expect(chart().getByText(`No books finished in ${YEAR - 1}.`)).toBeTruthy();
  });
});
