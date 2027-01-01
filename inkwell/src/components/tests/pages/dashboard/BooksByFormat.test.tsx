import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BooksByFormat, BooksByFormatSkeleton } from "@/components/pages/dashboard/BooksByFormat";
import { requireUser } from "@/server/auth/auth.guard";
import { getFormatBreakdown } from "@/server/stats/stats.service";
import type { FormatBreakdown } from "@/types/stats.type";
import { currentYear } from "@/server/goals/goal.rules";
import { expectAccessible } from "../../a11y";

const YEAR = currentYear(new Date());

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getFormatBreakdown: vi.fn() }));

const INFO = "About Books finished by format";
const NOTE = "A book with several formats counts in each.";
const show = async (breakdown: FormatBreakdown) => {
  vi.mocked(getFormatBreakdown).mockResolvedValue(breakdown);
  render(await BooksByFormat({ year: YEAR, className: "col-span-6" }));
};
const chart = () => within(screen.getByRole("region", { name: "Books finished by format" }));
const arcs = () => [...document.querySelectorAll(".recharts-pie-sector path")];

beforeEach(() => {
  vi.clearAllMocks();
  // jsdom has no layout, and the chart draws nothing at 0 by 0.
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(160);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(160);
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("BooksByFormat", () => {
  it("draws a part for each format, with its name and the books finished", async () => {
    await show({
      finished: 4,
      parts: [
        { format: "EBOOK", count: 1 },
        { format: "AUDIO", count: 2 },
        { format: "PHYSICAL", count: 3 },
        { format: null, count: 1 },
      ],
    });
    expect(getFormatBreakdown).toHaveBeenCalledWith("user-1", YEAR);
    expect(chart().getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Ebook",
      "Audiobook",
      "Physical",
      "Not owned",
    ]);
    expect(chart().getByText("4").parentElement?.textContent).toBe("4books");
    expect(arcs().map((arc) => arc.getAttribute("fill"))).toEqual([
      "var(--chart-3)",
      "var(--foreground)",
      "var(--color-anzac-600)",
      "var(--chart-5)",
    ]);
    expect(document.querySelector("svg [tabindex='0'], svg[tabindex='0']")).toBeNull();
    fireEvent.click(chart().getByRole("button", { name: INFO }));
    expect(await screen.findByText(NOTE)).toBeTruthy();
    await expectAccessible();
  });

  it("closes the ring with one format, and needs no note", async () => {
    await show({ finished: 1, parts: [{ format: "PHYSICAL", count: 1 }] });
    expect(arcs().map((arc) => arc.getAttribute("stroke-width"))).toEqual(["0"]);
    expect(chart().queryByRole("button", { name: INFO })).toBeNull();
  });

  it("says when nothing was finished this year", async () => {
    await show({ finished: 0, parts: [] });
    expect(chart().getByText("No books finished this year yet.")).toBeTruthy();
    expect(chart().queryByRole("list")).toBeNull();
    await expectAccessible();
  });

  it("has a skeleton in the same place", () => {
    render(<BooksByFormatSkeleton className='col-span-6' />);
    expect(screen.getByRole("region", { name: "Books finished by format" }).className).toContain("col-span-6");
  });
});
