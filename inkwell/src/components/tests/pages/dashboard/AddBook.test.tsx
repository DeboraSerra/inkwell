import { localToday } from "@/components/common/date-input";
import { AddBook } from "@/components/pages/dashboard/CurrentlyReading/AddBook";
import { toast } from "@/components/ui/toast";
import { loadLogBooks } from "@/server/journal/journal.controller";
import { changeBookStatus } from "@/server/library/library.controller";
import type { LogBook } from "@/types/journal.type";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../a11y";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
const shelves = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/pages/context", () => ({ useBooksContext: () => shelves }));
vi.mock("@/server/journal/journal.controller", () => ({ loadLogBooks: vi.fn() }));
vi.mock("@/server/library/library.controller", () => ({ changeBookStatus: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const book = (id: string, title: string, fields: Partial<LogBook> = {}): LogBook => ({
  id,
  title,
  authors: [],
  coverUrl: null,
  status: "TO_READ",
  logged: false,
  ...fields,
});

const onAdded = vi.fn();
const openDialog = async () => {
  render(<AddBook active onAdded={onAdded} />);
  await userEvent.click(screen.getByRole("button", { name: "Add a book from your TBR" }));
  return screen.findByRole("dialog", { name: "What are you reading next?" });
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadLogBooks).mockResolvedValue({
    books: [
      book("r1", "Emma", { status: "READING" }),
      book("f1", "Persuasion", { status: "FINISHED" }),
      book("t1", "Dune", { authors: ["Frank Herbert"] }),
      book("t2", "The Hobbit"),
    ],
  });
  vi.mocked(changeBookStatus).mockResolvedValue({ book: { id: "t1", status: "READING", formats: [] } });
});

describe("AddBook", () => {
  it("lists only the TBR, with a search", async () => {
    const dialog = within(await openDialog());
    expect(loadLogBooks).toHaveBeenCalledWith(localToday());
    const list = await dialog.findByRole("list", { name: "Books" });
    expect(within(list).getAllByRole("button").map((row) => row.textContent)).toEqual(["DuneFrank Herbert", "The Hobbit"]);
    await expectAccessible();
    await userEvent.type(dialog.getByRole("searchbox"), "herb");
    expect(within(dialog.getByRole("list", { name: "Books" })).getAllByRole("button")).toHaveLength(1);
    await userEvent.type(dialog.getByRole("searchbox"), "zzz");
    expect(dialog.getByText("No books match your search.")).toBeTruthy();
  });

  it("moves the chosen book to Reading with no date, and closes", async () => {
    const dialog = within(await openDialog());
    await userEvent.click(await dialog.findByRole("button", { name: /Dune/ }));
    expect(vi.mocked(changeBookStatus).mock.calls).toEqual([["t1", "READING"]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onAdded).toHaveBeenCalledWith("t1");
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(shelves.refresh).toHaveBeenCalledTimes(1);
    expect(toast.add).toHaveBeenCalledWith({ description: "Dune moved to Reading." });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add a book from your TBR" }));
  });

  it.each([
    ["refused", () => vi.mocked(changeBookStatus).mockResolvedValue({ error: "Can't move." }), "Can't move."],
    ["failed", () => vi.mocked(changeBookStatus).mockRejectedValue(new Error("offline")), "couldn't be moved"],
  ])("stays open when the move is %s", async (_case, arrange, message) => {
    arrange();
    const dialog = within(await openDialog());
    await userEvent.click(await dialog.findByRole("button", { name: /Dune/ }));
    expect((await dialog.findByRole("alert")).textContent).toContain(message);
    expect(dialog.getByRole("button", { name: /Hobbit/ })).toBeTruthy();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("says when the TBR is empty, or couldn't be loaded", async () => {
    vi.mocked(loadLogBooks).mockResolvedValueOnce({ books: [] });
    const dialog = within(await openDialog());
    expect((await dialog.findByRole("link", { name: "Add a book to it" })).getAttribute("href")).toBe("/books/new");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    vi.mocked(loadLogBooks).mockRejectedValueOnce(new Error("offline"));
    await userEvent.click(screen.getByRole("button", { name: "Add a book from your TBR" }));
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be loaded");
  });
});
