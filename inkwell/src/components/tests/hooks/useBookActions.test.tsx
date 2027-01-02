import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useShelfSelection } from "@/hooks/use-shelf-selection";
import { ShelfSelectionProvider } from "@/components/contexts/ShelfSelectionContext";
import { toast } from "@/components/ui/toast";
import { useBookActions } from "@/hooks/useBookActions";
import * as enrichmentController from "@/server/enrichment/enrichment.controller";
import * as controller from "@/server/library/library.controller";
import type { ShelfBook } from "@/types/books.type";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/library/library.controller", () => ({
  changeBookFormats: vi.fn(),
  changeBookStatus: vi.fn(),
  editBook: vi.fn(),
  moveBookWithDates: vi.fn(),
  removeBook: vi.fn(),
}));
vi.mock("@/server/enrichment/enrichment.controller", () => ({ enrichAllLibraryBooks: vi.fn(), enrichLibraryBook: vi.fn() }));
const context = vi.hoisted(() => ({ refresh: vi.fn(), filters: { status: "TO_READ" } }));
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => context }));

const offerRating = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-offer-rating", () => ({ useOfferRating: () => offerRating }));

const actions = vi.mocked(controller);
const book = { id: "ub-1", title: "Dune", status: "TO_READ" } as ShelfBook;

// The hook with the card already selected, so deselecting it shows.
const setup = () => {
  const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
    <ShelfSelectionProvider>{children}</ShelfSelectionProvider>
  );
  const { result } = renderHook(() => ({ actions: useBookActions(book), selection: useShelfSelection() }), { wrapper });
  act(() => result.current.selection.select(["ub-1", "ub-2"]));
  return result;
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useBookActions on a book's own page", () => {
  it("works without a shelf selection, and calls back after a change and a removal", async () => {
    const onChanged = vi.fn();
    const onRemoved = vi.fn();
    const { result } = renderHook(() => useBookActions({ ...book, status: "FINISHED" }, { onChanged, onRemoved }));
    actions.editBook.mockResolvedValue({ book: { id: "ub-1", status: "FINISHED", formats: [] } });
    await act(async () => {
      await result.current.edit(new FormData());
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    // Not "Moved to Finished": the shelf showing (TBR) isn't the book's list.
    expect(toast.add).toHaveBeenCalledWith({ description: "Changes saved." });
    actions.removeBook.mockResolvedValue({});
    await act(async () => result.current.remove());
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });
});

describe("useBookActions", () => {
  it("moves the book to another list, deselects it and says where it went", async () => {
    actions.changeBookStatus.mockResolvedValue({ book: { id: "ub-1", status: "FINISHED", formats: [] } });
    const result = setup();
    await act(async () => result.current.actions.move("FINISHED"));
    // With the reader's calendar day, which a move to DNF records.
    expect(actions.changeBookStatus).toHaveBeenCalledWith("ub-1", "FINISHED", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
    expect(context.refresh).toHaveBeenCalled();
    expect(result.current.selection.selected).toEqual(["ub-2"]);
    expect(toast.add).toHaveBeenCalledWith({ description: "Moved to Finished." });
  });

  it("offers to rate a book it just finished, and no other", async () => {
    const result = setup();
    actions.moveBookWithDates.mockResolvedValueOnce({ book: { id: "ub-1", status: "READING", formats: [] } });
    await act(async () => void (await result.current.actions.moveWithDates("READING", new FormData())));
    expect(offerRating).not.toHaveBeenCalled();
    actions.moveBookWithDates.mockResolvedValueOnce({ book: { id: "ub-1", status: "FINISHED", formats: [], finishedReadId: "r1" } });
    await act(async () => void (await result.current.actions.moveWithDates("FINISHED", new FormData())));
    expect(offerRating).toHaveBeenCalledWith({ id: "r1", title: "Dune", owned: expect.any(Array) });
  });

  it("keeps a book that stays on this list selected, with no toast", async () => {
    actions.changeBookFormats.mockResolvedValue({ book: { id: "ub-1", status: "TO_READ", formats: ["EBOOK"] } });
    const result = setup();
    await act(async () => result.current.actions.setFormats(["EBOOK"]));
    expect(actions.changeBookFormats).toHaveBeenCalledWith("ub-1", ["EBOOK"]);
    expect(context.refresh).toHaveBeenCalled();
    expect(result.current.selection.selected).toEqual(["ub-1", "ub-2"]);
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("shows an error and changes nothing when the move fails", async () => {
    actions.changeBookStatus.mockResolvedValue({ error: "Book not found." });
    const result = setup();
    await act(async () => result.current.actions.move("DNF"));
    expect(toast.add).toHaveBeenCalledWith({ description: "Book not found.", type: "error" });
    expect(context.refresh).not.toHaveBeenCalled();
    expect(result.current.selection.selected).toEqual(["ub-1", "ub-2"]);
  });

  it("resolves a move with dates true only when it worked, so the dialog can close", async () => {
    const result = setup();
    const form = new FormData();
    actions.moveBookWithDates.mockResolvedValueOnce({ book: { id: "ub-1", status: "FINISHED", formats: [] } });
    await expect(result.current.actions.moveWithDates("FINISHED", form)).resolves.toBe(true);
    expect(actions.moveBookWithDates).toHaveBeenCalledWith("ub-1", "FINISHED", form);
    actions.moveBookWithDates.mockResolvedValueOnce({ error: "Enter a valid date." });
    await expect(result.current.actions.moveWithDates("FINISHED", form)).resolves.toBe(false);
  });

  it("says the changes were saved when an edited book stays on this list", async () => {
    actions.editBook.mockResolvedValue({ book: { id: "ub-1", status: "TO_READ", formats: [] } });
    const result = setup();
    let closed = false;
    await act(async () => {
      closed = await result.current.actions.edit(new FormData());
    });
    expect(closed).toBe(true);
    expect(toast.add).toHaveBeenCalledWith({ description: "Changes saved." });
  });

  it("says where an edited book moved instead", async () => {
    actions.editBook.mockResolvedValue({ book: { id: "ub-1", status: "WISHLIST", formats: [] } });
    const result = setup();
    await act(async () => {
      await result.current.actions.edit(new FormData());
    });
    expect(toast.add).toHaveBeenCalledTimes(1);
    expect(toast.add).toHaveBeenCalledWith({ description: "Moved to Wishlist." });
  });

  it("keeps the edit dialog open on an error", async () => {
    actions.editBook.mockResolvedValue({ error: "Give the book a title." });
    const result = setup();
    await expect(result.current.actions.edit(new FormData())).resolves.toBe(false);
    expect(toast.add).toHaveBeenCalledWith({ description: "Give the book a title.", type: "error" });
  });

  it("removes the book, deselects it and names it", async () => {
    actions.removeBook.mockResolvedValue({});
    const result = setup();
    await act(async () => result.current.actions.remove());
    expect(actions.removeBook).toHaveBeenCalledWith("ub-1");
    expect(result.current.selection.selected).toEqual(["ub-2"]);
    expect(context.refresh).toHaveBeenCalled();
    expect(toast.add).toHaveBeenCalledWith({ description: "Removed “Dune” from your library." });
  });

  it("keeps the book when removing fails", async () => {
    actions.removeBook.mockResolvedValue({ error: "Book not found." });
    const result = setup();
    await act(async () => result.current.actions.remove());
    expect(toast.add).toHaveBeenCalledWith({ description: "Book not found.", type: "error" });
    expect(result.current.selection.selected).toEqual(["ub-1", "ub-2"]);
    expect(context.refresh).not.toHaveBeenCalled();
  });

  it("enriches a book, shows it again and says so", async () => {
    vi.mocked(enrichmentController.enrichLibraryBook).mockResolvedValue({ message: "Genres, tropes and tags added." });
    const result = setup();
    await act(async () => result.current.actions.enrich());
    expect(enrichmentController.enrichLibraryBook).toHaveBeenCalledWith("ub-1");
    expect(context.refresh).toHaveBeenCalled();
    expect(toast.add).toHaveBeenCalledWith({ description: "Genres, tropes and tags added." });
  });

  it("sends every waiting book instead when asked for all", async () => {
    vi.mocked(enrichmentController.enrichAllLibraryBooks).mockResolvedValue({ message: "Sent 7 books to the AI." });
    const result = setup();
    await act(async () => result.current.actions.enrich(true));
    expect(enrichmentController.enrichAllLibraryBooks).toHaveBeenCalledTimes(1);
    expect(enrichmentController.enrichLibraryBook).not.toHaveBeenCalled();
    expect(toast.add).toHaveBeenCalledWith({ description: "Sent 7 books to the AI." });
  });

  it("shows an enrichment error and reloads nothing", async () => {
    vi.mocked(enrichmentController.enrichLibraryBook).mockResolvedValue({ error: "Too many lookups. Try again in a minute." });
    const result = setup();
    await act(async () => result.current.actions.enrich());
    expect(toast.add).toHaveBeenCalledWith({ description: "Too many lookups. Try again in a minute.", type: "error" });
    expect(context.refresh).not.toHaveBeenCalled();
  });

  it("is busy while a move runs", async () => {
    let finish: (value: object) => void = () => {};
    actions.changeBookStatus.mockReturnValue(new Promise((resolve) => (finish = resolve)) as never);
    const result = setup();
    act(() => result.current.actions.move("READING"));
    expect(result.current.actions.busy).toBe(true);
    await act(async () => finish({}));
    expect(result.current.actions.busy).toBe(false);
  });
});
