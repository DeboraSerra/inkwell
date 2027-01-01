import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Challenges } from "@/components/pages/dashboard/Challenges";
import { requireUser } from "@/server/auth/auth.guard";
import { getOpenChallenges } from "@/server/challenges/challenge.service";
import { loadSuggestions } from "@/server/challenges/challenge.controller";
import { isSectionShown } from "@/server/notebook/notebook.service";
import { getShownChallenges } from "@/server/dashboard/dashboard.service";
import type { OpenChallenge } from "@/types/challenges.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/challenges/challenge.controller", () => ({ loadSuggestions: vi.fn() }));
vi.mock("@/server/notebook/notebook.service", () => ({ isSectionShown: vi.fn() }));
vi.mock("@/server/challenges/challenge.service", () => ({ getOpenChallenges: vi.fn() }));
vi.mock("@/server/dashboard/dashboard.service", () => ({ getShownChallenges: vi.fn() }));

const open = (id: string, name: string, filled: number, total: number): OpenChallenge => ({
  id,
  kind: name === "Bingo" ? "BINGO" : "ALPHABET",
  genre: "",
  name,
  page: 3,
  filled,
  total,
  books: Array.from({ length: filled }, (_, index) => ({ id: `b${index}`, title: `Book ${index}`, coverUrl: null, place: index + 1, asks: `Asks ${index + 1}` })),
  left: Array.from({ length: total - filled }, (_, index) => ({ place: filled + index + 1, asks: `Asks ${filled + index + 1}` })),
});

// A Server Component: awaited, then rendered.
const show = async () => render(await Challenges({ year: 2026, className: "col-span-12" }));
const texts = (list: string) => within(screen.getByRole("list", { name: list })).getAllByRole("listitem").map(({ textContent }) => textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isSectionShown).mockResolvedValue(true);
  vi.useFakeTimers({ now: new Date("2026-06-15T12:00:00Z"), toFake: ["Date"] });
  vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [{ id: "b9", title: "Ulysses", authors: ["James Joyce"], coverUrl: null }] });
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getShownChallenges).mockResolvedValue(["BINGO", "ALPHABET"]);
  vi.mocked(getOpenChallenges).mockResolvedValue([open("c1", "Alphabet", 2, 26), { ...open("c2", "Bingo", 0, 3), page: 4 }]);
});

afterEach(() => vi.useRealTimers());

describe("Challenges", () => {
  it("shows one's progress, its books and what's left", async () => {
    await show();
    expect(getOpenChallenges).toHaveBeenCalledWith("user-1", 2026, ["BINGO", "ALPHABET"]);
    expect(screen.getByRole("region", { name: "Reading challenges" })).toBeTruthy();
    const panel = screen.getByRole("tabpanel", { name: "Alphabet" });
    expect(panel.textContent).toContain("2 / 26");
    expect(within(panel).getByRole("button", { name: "Book 0, for Asks 1" })).toBeTruthy();
    expect(texts("Still to fill in Alphabet")).toHaveLength(24);
    expect(screen.queryByText(/more$/)).toBeNull();
    expect(screen.getByRole("link", { name: "Open journal: Alphabet" }).getAttribute("href")).toBe("/journal/2026/challenges/3");
    await expectAccessible();
  });

  it("keeps to the squares that fit, and counts the rest", async () => {
    // Five to a line, and room for one.
    const clientHeight = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(24);
    const offsetTop = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return Math.floor(Array.from(this.parentElement?.children ?? []).indexOf(this) / 5) * 30;
    });
    await show();
    const items = Array.from(screen.getByRole("list", { name: "Still to fill in Alphabet" }).children);
    expect(items.filter(({ className }) => !className.includes("invisible")).map(({ textContent }) => textContent)).toEqual(["Asks 3", "Asks 4", "Asks 5", "Asks 6", "Asks 7"]);
    expect(screen.getByText("and 19 more")).toBeTruthy();
    offsetTop.mockRestore();
    clientHeight.mockRestore();
  });

  it("changes challenge with the tabs", async () => {
    await show();
    await userEvent.click(screen.getByRole("tab", { name: "Bingo" }));
    expect(screen.getByRole("tabpanel", { name: "Bingo" }).textContent).toContain("0 / 3");
    expect(screen.queryByRole("list", { name: "Books in Bingo" })).toBeNull();
    expect(screen.getByRole("link", { name: "Open journal: Bingo" }).getAttribute("href")).toBe("/journal/2026/challenges/4");
    expect(texts("Still to fill in Bingo")).toEqual(["Asks 1", "Asks 2", "Asks 3"]);
    await expectAccessible();
  });

  it("goes to the first when the one picked is filled meanwhile", async () => {
    const { rerender } = await show();
    await userEvent.click(screen.getByRole("tab", { name: "Bingo" }));
    vi.mocked(getOpenChallenges).mockResolvedValue([open("c1", "Alphabet", 2, 26)]);
    rerender(await Challenges({ year: 2026 }));
    expect(screen.getByRole("tabpanel", { name: "Alphabet" })).toBeTruthy();
  });

  it("suggests books of the TBR for an empty square, on hover", async () => {
    await show();
    await userEvent.hover(screen.getByRole("button", { name: "Asks 3" }));
    const popup = await screen.findByRole("dialog", { name: "No book for Asks 3 yet" });
    expect((await within(popup).findByRole("link", { name: /Ulysses/ })).getAttribute("href")).toBe("/books/b9");
    expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c1", 3);
    await expectAccessible();
  });

  it("suggests with a press too, and says when nothing fits", async () => {
    vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [] });
    await show();
    await userEvent.click(screen.getByRole("tab", { name: "Bingo" }));
    screen.getByRole("button", { name: "Asks 2" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: "No book for “Asks 2” yet" })).toBeTruthy();
    expect(await screen.findByText("Nothing in your TBR fits “Asks 2”.")).toBeTruthy();
  });

  it("suggests nothing in a past year, or for a custom challenge", async () => {
    vi.mocked(getOpenChallenges).mockResolvedValue([{ ...open("c3", "Mine", 0, 2), kind: "CUSTOM" }]);
    const { unmount } = await show();
    expect(texts("Still to fill in Mine")).toEqual(["Asks 1", "Asks 2"]);
    expect(screen.queryByRole("button", { name: "Asks 1" })).toBeNull();
    unmount();
    vi.setSystemTime("2027-01-15T12:00:00Z");
    vi.mocked(getOpenChallenges).mockResolvedValue([open("c1", "Alphabet", 0, 2)]);
    await show();
    expect(screen.queryByRole("button", { name: "Asks 1" })).toBeNull();
  });

  it("has no link when the journal doesn't have the challenges", async () => {
    vi.mocked(isSectionShown).mockResolvedValue(false);
    await show();
    expect(screen.getByRole("tab", { name: "Alphabet" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Open journal/ })).toBeNull();
    expect(isSectionShown).toHaveBeenCalledWith("user-1", "challenges");
  });

  it("isn't there with none open", async () => {
    vi.mocked(getOpenChallenges).mockResolvedValue([]);
    const { container } = await show();
    expect(container.innerHTML).toBe("");
  });
});
