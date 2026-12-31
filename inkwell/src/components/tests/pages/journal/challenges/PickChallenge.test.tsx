import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PickChallenge } from "@/components/pages/journal/challenges/PickChallenge";
import { dealAuthors, dealBingo, dealGenres, startChallenge } from "@/server/challenges/challenge.controller";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/challenges/challenge.controller", () => ({ startChallenge: vi.fn(), dealBingo: vi.fn(), dealAuthors: vi.fn(), dealGenres: vi.fn() }));

const line = () => screen.getByRole("button", { name: "Alphabet challenge Start" });

const GENRES = [{ name: "Romance", covered: 8, tropes: 12 }, { name: "Fantasy", covered: 3, tropes: 12 }];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(startChallenge).mockResolvedValue({ place: 1 });
});

it("starts one and opens its page", async () => {
  render(<PickChallenge year={2026} challenges={[]} tropeGenres={GENRES} />);
  await expectAccessible();
  fireEvent.click(line());
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/challenges/2", { scroll: false }));
  expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "ALPHABET", undefined);
});

it.each([[{ error: "You already have this challenge this year." }], [new Error("offline")]])("stays there when it can't be started", async (problem) => {
  if (problem instanceof Error) vi.mocked(startChallenge).mockRejectedValue(problem);
  else vi.mocked(startChallenge).mockResolvedValue(problem);
  render(<PickChallenge year={2026} challenges={[]} tropeGenres={GENRES} />);
  fireEvent.click(line());
  await waitFor(() => expect(line().getAttribute("aria-disabled")).toBe("false"));
  expect(startChallenge).toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});

it("opens one already started, and says how far along it is", async () => {
  const squares = [{ place: 1, asks: "A", read: null }];
  render(<PickChallenge year={2026} challenges={[{ id: "c1", kind: "ALPHABET", look: "COVERS", genre: "", squares, filled: 0 }]} tropeGenres={[]} />);
  expect(screen.getByRole("link", { name: "Alphabet challenge 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/2");
  expect(screen.queryByRole("button", { name: /Alphabet/ })).toBeNull();
  await expectAccessible();
});

it("asks for a genre before starting the tropes", async () => {
  vi.mocked(startChallenge).mockResolvedValue({ place: 2 });
  render(<PickChallenge year={2026} challenges={[]} tropeGenres={GENRES} />);
  fireEvent.click(screen.getByRole("button", { name: "Trope challenge Start" }));
  const genres = await screen.findAllByRole("menuitem");
  expect(genres).toHaveLength(2);
  expect(genres[0]).toBe(screen.getByRole("menuitem", { name: "Romance 8 of 12 tropes in your TBR" }));
  expect(genres[1]).toBe(screen.getByRole("menuitem", { name: "Fantasy 3 of 12 tropes in your TBR" }));
  expect(screen.getByText("8/12")).toBeTruthy();
  expect(startChallenge).not.toHaveBeenCalled();
  await expectAccessible();
  fireEvent.click(genres[0]);
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/challenges/3", { scroll: false }));
  expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "TROPES", "Romance");
});

it("starts another trope challenge, of a genre the year doesn't have", async () => {
  const romance = { id: "c2", kind: "TROPES" as const, look: "COVERS" as const, genre: "Romance", squares: [{ place: 1, asks: "First Love", read: null }], filled: 0 };
  const { rerender } = render(<PickChallenge year={2026} challenges={[romance]} tropeGenres={GENRES} />);
  expect(screen.getByRole("link", { name: "Romance trope challenge 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/2");
  fireEvent.click(screen.getByRole("button", { name: "Trope challenge Start" }));
  expect(await screen.findAllByRole("menuitem")).toEqual([screen.getByRole("menuitem", { name: "Fantasy 3 of 12 tropes in your TBR" })]);
  rerender(<PickChallenge year={2026} challenges={[romance, { ...romance, id: "c3", genre: "Fantasy" }]} tropeGenres={GENRES} />);
  expect(screen.getAllByRole("link", { hidden: true })).toHaveLength(2);
  expect(screen.queryByRole("button", { name: "Trope challenge Start", hidden: true })).toBeNull();
  // The line stays, with those started under it.
  const line = screen.getByText("All started").closest("li");
  expect(line?.textContent).toContain("Trope challenge");
  expect(line?.querySelectorAll("li a")).toHaveLength(2);
});

describe("the bingo", () => {
  const card = (first: string, fillable = 17) => ({ prompts: [first, ...Array.from({ length: 23 }, (_, index) => `Prompt ${index}`)], shape: "CAT" as const, fillable });
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Bingo challenge Start" }));

  it("shows a card to shuffle, and starts the one shown", async () => {
    vi.mocked(dealBingo).mockResolvedValueOnce({ card: card("A classic") }).mockResolvedValueOnce({ card: card("Magic", 9) });
    render(<PickChallenge year={2026} challenges={[]} tropeGenres={[]} />);
    expect(dealBingo).not.toHaveBeenCalled();
    open();
    const dialog = within(await screen.findByRole("dialog", { name: "Your bingo card" }));
    expect(await dialog.findByText("A classic")).toBeTruthy();
    expect(dialog.getAllByRole("listitem")).toHaveLength(25);
    expect(dialog.getAllByRole("listitem")[12].textContent).toBe("Free");
    expect(dialog.getByText("Your TBR can fill 17 of 24 squares")).toBeTruthy();
    await expectAccessible();
    fireEvent.click(dialog.getByRole("button", { name: "Shuffle" }));
    expect(await dialog.findByText("Magic")).toBeTruthy();
    expect(dialog.getByText("Your TBR can fill 9 of 24 squares")).toBeTruthy();
    expect(dialog.queryByText("A classic")).toBeNull();
    expect(startChallenge).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/challenges/2", { scroll: false }));
    expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "BINGO", "", { prompts: card("Magic").prompts, shape: "CAT" });
  });

  it("offers another only once the ones started are full", async () => {
    const read = { id: "r1", bookId: "b1", title: "Dune", coverUrl: null };
    const bingo = (id: string, asks: string, isFull: boolean) => ({ id, kind: "BINGO" as const, look: "COVERS" as const, genre: "", shape: "SUN" as const, squares: [{ place: 1, asks, read: isFull ? read : null }], filled: isFull ? 1 : 0 });
    const show = (...challenges: ReturnType<typeof bingo>[]) => <PickChallenge year={2026} challenges={challenges} tropeGenres={[]} />;
    const { rerender } = render(show(bingo("c1", "Magic", false)));
    expect(screen.getByRole("link", { name: "Bingo challenge 1 0 of 1" })).toBeTruthy();
    // The line stays, with those started under it.
    expect(screen.getByText("In progress").closest("li")?.querySelectorAll("li a")).toHaveLength(1);
    await expectAccessible();
    expect(screen.queryByRole("button", { name: /bingo/i })).toBeNull();
    rerender(show(bingo("c1", "Magic", true)));
    vi.mocked(dealBingo).mockResolvedValue({ card: card("A classic") });
    fireEvent.click(screen.getByRole("button", { name: "Bingo challenge Start" }));
    expect(await within(await screen.findByRole("dialog")).findByText("A classic")).toBeTruthy();
    expect(dealBingo).toHaveBeenCalledWith(2026);
    // Started: its dialog closes, and the two are told apart.
    rerender(show(bingo("c1", "Magic", true), bingo("c2", "A classic", false)));
    expect(await screen.findByRole("link", { name: "Bingo challenge 1 1 of 1" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Bingo challenge 2 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/3");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: /bingo/i })).toBeNull();
  });

  it("can't start without a card", async () => {
    vi.mocked(dealBingo).mockRejectedValue(new Error("offline"));
    render(<PickChallenge year={2026} challenges={[]} tropeGenres={[]} />);
    open();
    const dialog = within(await screen.findByRole("dialog"));
    const shuffle = dialog.getByRole("button", { name: "Shuffle" });
    await waitFor(() => expect(shuffle.getAttribute("aria-disabled")).toBe("false"));
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    expect(startChallenge).not.toHaveBeenCalled();
    vi.mocked(dealBingo).mockResolvedValue({ card: card("Magic") });
    fireEvent.click(shuffle);
    expect(await dialog.findByText("Magic")).toBeTruthy();
  });
});

describe("the authors", () => {
  const names = (first: string) => [first, ...Array.from({ length: 9 }, (_, index) => `Author ${index}`)];

  it("shows new ones to shuffle, and starts with those shown", async () => {
    vi.mocked(dealAuthors).mockResolvedValueOnce({ card: names("Ann Lee") }).mockResolvedValueOnce({ card: names("Bo Ek") });
    render(<PickChallenge year={2026} challenges={[]} tropeGenres={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Author challenge Start" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Your new authors" }));
    expect(await dialog.findByText("Ann Lee")).toBeTruthy();
    expect(dialog.getAllByRole("listitem")).toHaveLength(10);
    await expectAccessible();
    fireEvent.click(dialog.getByRole("button", { name: "Shuffle" }));
    expect(await dialog.findByText("Bo Ek")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "AUTHORS", "", undefined, names("Bo Ek")));
  });

  it.each([false, true])("only opens the one a year has (past: %s)", (isPast) => {
    render(<PickChallenge year={2026} challenges={[{ id: "c1", kind: "AUTHORS", look: "COVERS", genre: "", squares: [{ place: 1, asks: "Ann Lee", read: null }], filled: 0 }]} tropeGenres={[]} isPast={isPast} />);
    expect(screen.getByRole("link", { name: "Author challenge 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/2");
    expect(screen.queryByRole("button", { name: /Author/ })).toBeNull();
  });
});

it("shows the genres drawn before starting them", async () => {
  const card = Array.from({ length: 12 }, (_, index) => `Genre ${index}`);
  vi.mocked(dealGenres).mockResolvedValue({ card });
  render(<PickChallenge year={2026} challenges={[]} tropeGenres={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Genre challenge Start" }));
  const dialog = within(await screen.findByRole("dialog", { name: "Your genres" }));
  expect(await dialog.findByText("Genre 11")).toBeTruthy();
  expect(dialog.getAllByRole("listitem")).toHaveLength(12);
  await expectAccessible();
  fireEvent.click(dialog.getByRole("button", { name: "Start" }));
  await waitFor(() => expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "GENRES", "", undefined, card));
});
