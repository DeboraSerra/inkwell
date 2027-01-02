import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BooksByAuthor, BooksByAuthorSkeleton } from "@/components/pages/dashboard/BooksByAuthor";
import { requireUser } from "@/server/auth/auth.guard";
import { getAuthorBreakdown } from "@/server/stats/stats.service";
import type { AuthorBreakdown } from "@/types/stats.type";
import { currentYear } from "@/server/goals/goal.rules";
import { expectAccessible } from "../../a11y";

const YEAR = currentYear(new Date());

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getAuthorBreakdown: vi.fn() }));

const show = async (breakdown: AuthorBreakdown) => {
  vi.mocked(getAuthorBreakdown).mockResolvedValue(breakdown);
  render(await BooksByAuthor({ year: YEAR, className: "col-span-6" }));
};
const chart = () => within(screen.getByRole("region", { name: "Most read authors" }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("BooksByAuthor", () => {
  it("names the most read author and draws a bar for each with its reads", async () => {
    await show({ authors: [{ name: "Nora Roberts", count: 10 }, { name: "Roxie Noir", count: 2 }], more: 2 });
    expect(getAuthorBreakdown).toHaveBeenCalledWith("user-1", YEAR);
    expect(chart().getByText("so far this year").parentElement?.textContent).toBe("Nora Robertsso far this year");
    expect(chart().getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Nora Roberts10 reads",
      "Roxie Noir2 reads",
    ]);
    const widths = [...document.querySelectorAll<HTMLElement>("li [style]")].map((bar) => bar.style.width);
    expect(widths).toEqual(["100%", "20%"]);
    expect(chart().getByText("and 2 more authors")).toBeTruthy();
    await expectAccessible();
  });

  it("doesn't fill the bar for two reads", async () => {
    await show({ authors: [{ name: "Sara Gruen", count: 2 }], more: 0 });
    expect(document.querySelector<HTMLElement>("li [style]")?.style.width).toBe("40%");
    expect(chart().queryByText(/more author/)).toBeNull();
  });

  it("says when no author has enough reads", async () => {
    await show({ authors: [], more: 0 });
    expect(chart().getByText("No author with 2 or more reads this year yet.")).toBeTruthy();
    expect(chart().queryByRole("list")).toBeNull();
    await expectAccessible();
  });

  it("has a skeleton in the same place", () => {
    render(<BooksByAuthorSkeleton className='col-span-6' />);
    expect(screen.getByRole("region", { name: "Most read authors" }).className).toContain("col-span-6");
  });
});
