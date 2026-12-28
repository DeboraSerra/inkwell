import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SeriesTracker } from "@/components/pages/journal/series/SeriesTracker";
import { addSeries, editSeries, removeSeries } from "@/server/series/series.controller";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/series/series.controller", () => ({ addSeries: vi.fn(), editSeries: vi.fn(), removeSeries: vi.fn() }));

const potter = { id: "s1", name: "Harry Potter", bookCount: 7 };
const show = (series = [potter], isLast = true) => render(<SeriesTracker year={2026} page={1} series={series} isLast={isLast} />);
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => vi.resetAllMocks());

describe("SeriesTracker", () => {
  it("draws a square for each book", async () => {
    show([potter, { id: "s2", name: "Sarah J. Maas", bookCount: 1 }]);
    expect(screen.getByRole("img", { name: "7 books" }).children).toHaveLength(7);
    expect(screen.getByRole("img", { name: "1 book" }).children).toHaveLength(1);
    await expectAccessible();
  });

  it.each([
    [13, 10, "8"],
    [21, 20, "10"],
  ])("puts the last line of %i squares on the right", (bookCount, first, column) => {
    show([{ ...potter, bookCount }]);
    const squares = [...screen.getByRole("img").children] as HTMLElement[];
    expect(squares[first].style.gridColumnStart).toBe(column);
    expect(squares.filter(({ style }) => style.gridColumnStart)).toHaveLength(1);
  });

  it.each([7, 10, 20])("moves nothing when the lines are full, with %i", (bookCount) => {
    show([{ ...potter, bookCount }]);
    expect([...screen.getByRole("img").children].some((square) => (square as HTMLElement).style.gridColumnStart)).toBe(false);
  });

  it("asks for the first one when there are none, and adds only on the last page", () => {
    const { unmount } = show([]);
    expect(screen.getByText(/Which series/)).toBeTruthy();
    unmount();
    show([potter], false);
    expect(screen.queryByRole("button", { name: "Add a series" })).toBeNull();
  });

  it("adds one, and goes to the page it's on", async () => {
    vi.mocked(addSeries).mockResolvedValue({ page: 2 });
    show();
    click("Add a series");
    await expectAccessible();
    type(/^Name/, "Bridgerton");
    type(/^Number of books/, "9");
    click("Add");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/series/2", { scroll: false }));
    expect(addSeries).toHaveBeenCalledWith(2026, { name: "Bridgerton", bookCount: "9" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps what was typed when it's refused, on the field to correct", async () => {
    vi.mocked(addSeries).mockResolvedValue({ error: "Too many.", field: "bookCount" });
    show();
    click("Add a series");
    type(/^Name/, "Discworld");
    type(/^Number of books/, "900");
    click("Add");
    expect(await screen.findByText("Too many.")).toBeTruthy();
    const count = screen.getByLabelText<HTMLInputElement>(/^Number of books/);
    expect(count.value).toBe("900");
    expect(count.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(count);
    expect(push).not.toHaveBeenCalled();
  });

  it("changes one from its name, and stays on its page", async () => {
    vi.mocked(editSeries).mockResolvedValue({ page: 1 });
    show();
    click("Edit Harry Potter");
    expect(screen.getByLabelText<HTMLInputElement>(/^Name/).value).toBe("Harry Potter");
    type(/^Number of books/, "8");
    click("Save");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(editSeries).toHaveBeenCalledWith("s1", { name: "Harry Potter", bookCount: "8" });
    expect(push).not.toHaveBeenCalled();
  });

  it("asks before removing one", async () => {
    vi.mocked(removeSeries).mockResolvedValue({});
    show();
    click("Edit Harry Potter");
    click("Remove series");
    const question = await screen.findByRole("alertdialog", { name: "Remove Harry Potter?" });
    await expectAccessible();
    expect(removeSeries).not.toHaveBeenCalled();
    fireEvent.click(within(question).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(removeSeries).toHaveBeenCalledExactlyOnceWith("s1"));
  });
});
