import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JournalHome from "@/app/(app)/journal/page";
import JournalPage, { generateMetadata } from "@/app/(app)/journal/[year]/[[...page]]/page";
import { requireUser } from "@/server/auth/auth.guard";
import { currentYear } from "@/server/goals/goal.rules";
import { getDashboardYears } from "@/server/stats/stats.service";
import { expectAccessible } from "../../a11y";

vi.mock("next/font/google", () => ({ Caveat: () => ({ variable: "font-caveat" }) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getDashboardYears: vi.fn() }));

const props = (year: string, ...page: string[]) => ({ params: Promise.resolve({ year, page: page.length ? page : undefined }) });
const show = async (year: string, ...page: string[]) => render(await JournalPage(props(year, ...page)));
const link = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
// Links with the look of a button, which Base UI gives a button's role.
const pageLink = (name: string) => screen.getByRole("button", { name }).getAttribute("href");

beforeEach(() => {
  vi.unstubAllEnvs();
  // Every section, built or not.
  vi.stubEnv("NODE_ENV", "development");
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getDashboardYears).mockResolvedValue([2026, 2025]);
});

describe("the journal", () => {
  it("opens a year's notebook on its contents, with a link to each section", async () => {
    await show("2025");
    const paper = screen.getByRole("region", { name: "Reading journal 2025" });
    expect(paper.className).toContain("notebook");
    expect(within(paper).getAllByRole("link")).toHaveLength(10);
    expect(link("Goal mosaic")).toBe("/journal/2025/mosaic");
    expect(getDashboardYears).toHaveBeenCalledWith("user-1");
    await expectAccessible();
  });

  it("goes from page to page, saying where to", async () => {
    await show("2026", "challenges");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reading challenges");
    expect(pageLink("Previous: Goal mosaic")).toBe("/journal/2026/mosaic");
    expect(pageLink("Next: Book of the month")).toBe("/journal/2026/favorites");
    await expectAccessible();
  });

  it("has nothing before the contents or after the last page", async () => {
    const { unmount } = await show("2026");
    expect(pageLink("Next: TBR tracker")).toBe("/journal/2026/tbr");
    expect(screen.queryByRole("button", { name: /^Previous/ })).toBeNull();
    unmount();
    await show("2026", "reviews");
    expect(screen.queryByRole("button", { name: /^Next/ })).toBeNull();
  });

  it("leaves out what isn't built once deployed", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await show("2026");
    expect(screen.getByText("The first pages are still being written.")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    await expect(JournalPage(props("2026", "mosaic"))).rejects.toThrow("not found");
  });

  it.each([["2024"], ["2027"], ["02026"], ["2026.0"], ["abc"], ["2026", "nope"], ["2026", "reviews", "2"]])("has no page at %s %s %s", async (year, ...page) => {
    await expect(JournalPage(props(year, ...page.filter(Boolean)))).rejects.toThrow("not found");
  });

  it("names each page in the browser's tab", async () => {
    await expect(generateMetadata(props("2026", "tbr"))).resolves.toEqual({ title: "TBR tracker · Journal 2026 · Inkwell" });
    await expect(generateMetadata(props("2026", "nope"))).resolves.toEqual({ title: "Journal · Inkwell" });
  });

  it("goes to this year's notebook from /journal, once signed in", async () => {
    await expect(JournalHome()).rejects.toThrow(`redirect /journal/${currentYear()}`);
    vi.mocked(requireUser).mockRejectedValue(new Error("sign in"));
    await expect(JournalHome()).rejects.toThrow("sign in");
  });
});
