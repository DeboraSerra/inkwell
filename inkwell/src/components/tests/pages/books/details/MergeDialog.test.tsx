import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { MergeDialog } from "@/components/pages/books/details/MergeDialog";
import { mergeBooks, previewMerge } from "@/server/library/merge.controller";
import { loadSeriesLibrary } from "@/server/series/series.controller";
import type { MergeBook, MergePreview } from "@/types/library.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/library/merge.controller", () => ({ previewMerge: vi.fn(), mergeBooks: vi.fn() }));
vi.mock("@/server/series/series.controller", () => ({ loadSeriesLibrary: vi.fn() }));
vi.mock("@/components/common/BookCover", () => ({ BookCover: () => null }));

const listed = (id: string, title: string) => ({ id, title, authors: ["Sarah J. Maas"], coverUrl: null });
const book = (overrides: Partial<MergeBook>): MergeBook => ({
  title: "", subtitle: null, coverUrl: "c", authors: ["Sarah J. Maas"], pageCount: null, audioMinutes: null, genre: "Fantasy", trope: null, tags: [], ...overrides,
});
const preview: MergePreview = {
  books: {
    this: book({ title: "Kingdom of Ash", language: "en", pageCount: 980, tags: ["war"] }),
    other: book({ title: "Reino de Cinzas", language: "pt", pageCount: 1000, tags: ["guerra"] }),
  },
  asked: ["pageCount", "tags"],
  status: "FINISHED", formats: ["EBOOK", "PHYSICAL"], reads: 2, joinsReads: false, repeated: 1,
};

const show = () => {
  const onClose = vi.fn();
  const onMerged = vi.fn();
  render(<MergeDialog userBookId='ub' onClose={onClose} onMerged={onMerged} />);
  return { onClose, onMerged };
};
const compare = async () => {
  await userEvent.click(await screen.findByRole("radio", { name: /Reino de Cinzas/ }));
  await userEvent.click(screen.getByRole("button", { name: "Compare" }));
  return screen.findByRole("alertdialog", { name: "Merge these two books?" });
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(loadSeriesLibrary).mockResolvedValue({ books: [listed("ub", "Kingdom of Ash"), listed("ub-pt", "Reino de Cinzas"), listed("x", "Dune")] });
  vi.mocked(previewMerge).mockResolvedValue({ preview });
  vi.mocked(mergeBooks).mockResolvedValue({});
});

it("offers the rest of the library, with a search", async () => {
  show();
  expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByText("Kingdom of Ash")).toBeNull();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Compare" }).disabled).toBe(true);
  await userEvent.type(screen.getByRole("searchbox"), "reino");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  await expectAccessible();
});

it("asks what to keep of each, following the main edition until chosen", async () => {
  const { onMerged } = show();
  const dialog = await compare();
  expect(previewMerge).toHaveBeenCalledWith("ub", "ub-pt");
  expect(dialog.textContent).toContain("can’t be undone");
  expect(dialog.textContent).toContain("On Finished, Ebook, Physical, with 2 reads. 1 read ended on the same day in both");
  await expectAccessible();
  const group = (name: RegExp) => within(within(dialog).getByRole("radiogroup", { name }));
  await userEvent.click(group(/^Main edition/).getByRole("radio", { name: /Reino de Cinzas/ }));
  expect(group(/^Pages/).getByRole("radio", { name: "1000" }).getAttribute("aria-checked")).toBe("true");
  await userEvent.click(group(/^Tags/).getByRole("radio", { name: "war" }));
  await userEvent.click(within(dialog).getByRole("button", { name: "Merge" }));
  await waitFor(() => expect(onMerged).toHaveBeenCalled());
  expect(mergeBooks).toHaveBeenCalledWith("ub", "ub-pt", { main: "other", details: expect.objectContaining({ pageCount: "other", tags: "this" }) });
});

it("can be done by keyboard, and opens the question on Cancel", async () => {
  const { onClose } = show();
  (await screen.findByRole("radio", { name: /Reino de Cinzas/ })).focus();
  await userEvent.keyboard(" ");
  await userEvent.type(screen.getByRole("searchbox"), "reino");
  screen.getByRole("button", { name: "Compare" }).focus();
  await userEvent.keyboard("{Enter}");
  const cancel = within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel" });
  await waitFor(() => expect(document.activeElement).toBe(cancel));
  await userEvent.keyboard("{Enter}");
  expect(onClose).toHaveBeenCalled();
  expect(mergeBooks).not.toHaveBeenCalled();
});

it("stays open with the reason when something fails", async () => {
  vi.mocked(previewMerge).mockResolvedValueOnce({ error: "Book not found in your library" });
  vi.mocked(mergeBooks).mockRejectedValueOnce(new Error("offline"));
  const { onMerged } = show();
  await userEvent.click(await screen.findByRole("radio", { name: /Reino de Cinzas/ }));
  await userEvent.click(screen.getByRole("button", { name: "Compare" }));
  expect(await screen.findByText("Book not found in your library")).toBeTruthy();
  await userEvent.click(within(await compare()).getByRole("button", { name: "Merge" }));
  expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
  expect(onMerged).not.toHaveBeenCalled();
});

it("says when the library can't be loaded", async () => {
  vi.mocked(loadSeriesLibrary).mockRejectedValue(new Error("offline"));
  show();
  expect(await screen.findByText(/couldn't be loaded/)).toBeTruthy();
});
