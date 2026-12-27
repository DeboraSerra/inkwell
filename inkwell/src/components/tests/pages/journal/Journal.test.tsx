import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JournalPage, { generateMetadata } from "@/app/(app)/journal/[year]/page";
import { requireUser } from "@/server/auth/auth.guard";
import { getDashboardYears } from "@/server/stats/stats.service";
import { expectAccessible } from "../../a11y";

vi.mock("next/font/google", () => ({ Caveat: () => ({ variable: "font-caveat" }) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getDashboardYears: vi.fn() }));

const page = (year: string) => JournalPage({ params: Promise.resolve({ year }) });

beforeEach(() => {
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getDashboardYears).mockResolvedValue([2026, 2025]);
});

describe("the journal", () => {
  it("opens a year's notebook, on its own paper", async () => {
    render(await page("2025"));
    const paper = screen.getByRole("region", { name: "Reading journal 2025" });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reading journal 2025");
    expect(paper.className).toContain("notebook");
    expect(getDashboardYears).toHaveBeenCalledWith("user-1");
    expect(await generateMetadata({ params: Promise.resolve({ year: "2025" }) })).toEqual({ title: "Journal 2025 · Inkwell" });
    await expectAccessible();
  });

  it.each(["2024", "2027", "02026", "2026.0", "abc"])("has no notebook for %s", async (year) => {
    await expect(page(year)).rejects.toThrow("not found");
  });
});
