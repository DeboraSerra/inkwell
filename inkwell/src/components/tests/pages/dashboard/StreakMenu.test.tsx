import { localToday } from "@/components/common/date-input";
import { StreakMenu } from "@/components/pages/dashboard/CurrentlyReading/StreakMenu";
import { toast } from "@/components/ui/toast";
import { loadLogBooks, saveLogDay } from "@/server/journal/journal.controller";
import type { LogBook } from "@/types/journal.type";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../a11y";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
const shelves = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/pages/context", () => ({ useBooksContext: () => shelves }));
vi.mock("@/server/journal/journal.controller", () => ({ loadLogBooks: vi.fn(), saveLogDay: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const book = (id: string, title: string, fields: Partial<LogBook> = {}): LogBook => ({
  id,
  title,
  authors: [],
  coverUrl: null,
  status: "READING",
  logged: false,
  ...fields,
});
const books = [
  book("r2", "Emma", { logged: true }),
  book("r1", "Dune", { authors: ["Frank Herbert"] }),
  book("t1", "The Hobbit", { status: "TO_READ" }),
];

const YEAR = Number(localToday().slice(0, 4));
const openCalendar = async (days: string[] = [], firstYear = YEAR) => {
  render(<StreakMenu days={days} firstYear={firstYear} />);
  await userEvent.click(screen.getByRole("button", { name: "Streak options" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Edit streak log" }));
  return screen.findByRole("dialog", { name: "Edit streak log" });
};
const openBooks = async () => {
  await openCalendar();
  await userEvent.click(screen.getByRole("button", { name: /^Today, / }));
  return screen.findByRole("dialog", { name: "What did you read?" });
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadLogBooks).mockResolvedValue({ books });
  vi.mocked(saveLogDay).mockResolvedValue({ moved: false });
});

describe("the streak log", () => {
  it("marks the days read in a calendar that ends today", async () => {
    await openCalendar([localToday()]);
    expect(screen.getByRole("button", { name: /^Today, .*, read$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /next month/i }).getAttribute("aria-disabled")).toBe("true");
    await expectAccessible();
  });

  it.each([
    [YEAR, [YEAR]],
    [YEAR - 2, [YEAR - 2, YEAR - 1, YEAR]],
  ])("offers only the reader's years, from %i to this one", async (firstYear, years) => {
    const dialog = await openCalendar([], firstYear);
    const select = within(dialog).getByRole("combobox", { name: /year/i });
    expect(within(select).getAllByRole("option").map((option) => Number(option.textContent))).toEqual(years);
  });

  it("lists the day's books ticked, and saves what was added and removed", async () => {
    const dialog = await openBooks();
    expect(loadLogBooks).toHaveBeenCalledWith(localToday());
    await within(dialog).findByRole("list", { name: "Books" });
    const boxes = within(dialog).getAllByRole("checkbox");
    expect(boxes.map((box) => box.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
    expect(within(dialog).getByRole("checkbox", { name: /The Hobbit.*TBR/ })).toBe(boxes[2]);
    await expectAccessible();

    await userEvent.click(boxes[0]);
    await userEvent.click(within(dialog).getByText("Dune"));
    // Nothing is saved, moved or closed until Save.
    expect(saveLogDay).not.toHaveBeenCalled();
    expect(boxes.map((box) => box.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(saveLogDay).toHaveBeenCalledWith(localToday(), { added: ["r1"], removed: ["r2"] });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "What did you read?" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Edit streak log" })).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label") ?? "").toMatch(/^Today, /));
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(shelves.refresh).not.toHaveBeenCalled();
    expect(toast.add).toHaveBeenCalledWith({ description: "Streak log saved." });
  });

  it("refreshes the shelves when a TBR book moved", async () => {
    vi.mocked(saveLogDay).mockResolvedValue({ moved: true });
    const dialog = await openBooks();
    await userEvent.click(await within(dialog).findByRole("checkbox", { name: /Hobbit/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(saveLogDay).toHaveBeenCalledWith(localToday(), { added: ["t1"], removed: [] });
    expect(shelves.refresh).toHaveBeenCalledTimes(1);
  });

  it("closes without saving when nothing changed", async () => {
    const dialog = await openBooks();
    await within(dialog).findByRole("list", { name: "Books" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "What did you read?" })).toBeNull());
    expect(saveLogDay).not.toHaveBeenCalled();
  });

  it("searches a long list, keeping what's ticked", async () => {
    vi.mocked(loadLogBooks).mockResolvedValue({ books: Array.from({ length: 60 }, (_, i) => book(`t${i}`, `Title ${i}`)) });
    const dialog = await openBooks();
    expect(await within(dialog).findByText("Showing 50 of 60. Search to find the others.")).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Title 3(?!\d)/ }));
    await userEvent.type(within(dialog).getByRole("searchbox"), "title 59{Enter}");
    expect(within(dialog).getAllByRole("checkbox")).toHaveLength(1);
    expect(saveLogDay).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("checkbox"));
    await userEvent.type(within(dialog).getByRole("searchbox"), "x");
    expect(within(dialog).getByText("No books match your search.")).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(saveLogDay).toHaveBeenCalledWith(localToday(), { added: ["t3", "t59"], removed: [] });
  });

  it("stays open with the reason when it isn't saved, or the books don't load", async () => {
    vi.mocked(saveLogDay).mockResolvedValue({ error: "Only books on Reading or your TBR can be logged." });
    const dialog = await openBooks();
    await userEvent.click(await within(dialog).findByRole("checkbox", { name: /Dune/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Only books on Reading");
    await userEvent.keyboard("{Escape}");
    vi.mocked(loadLogBooks).mockRejectedValue(new Error("offline"));
    await userEvent.click(await screen.findByRole("button", { name: /^Today, / }));
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be loaded");
  });
});
