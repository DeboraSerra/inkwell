import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PickChallenge } from "@/components/pages/journal/challenges/PickChallenge";
import { dealAuthors, dealBingo, dealGenres, startChallenge, startCustom } from "@/server/challenges/challenge.controller";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/challenges/challenge.controller", () => ({ startChallenge: vi.fn(), dealBingo: vi.fn(), dealAuthors: vi.fn(), dealGenres: vi.fn(), startCustom: vi.fn() }));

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

describe("a custom challenge", () => {
  const custom = (id: string, name: string, isFull = false) => ({
    id,
    kind: "CUSTOM" as const,
    look: "COVERS" as const,
    genre: "",
    name,
    squares: [{ place: 1, asks: "A gift", read: isFull ? { id: "r1", bookId: "b1", title: "Emma", coverUrl: null } : null }],
    filled: isFull ? 1 : 0,
  });
  const lines = (count: number) => Array.from({ length: count }, (_, index) => `Prompt ${index}`).join("\n");
  const open = async () => {
    render(<PickChallenge year={2026} challenges={[]} tropeGenres={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Custom challenge Start" }));
    return within(await screen.findByRole("dialog", { name: "Write a challenge" }));
  };
  type Dialog = Awaited<ReturnType<typeof open>>;
  const next = (dialog: Dialog, name = "Summer", format?: RegExp) => {
    fireEvent.change(dialog.getByRole("textbox", { name: /Name/ }), { target: { value: name } });
    if (format) fireEvent.click(dialog.getByRole("radio", { name: format }));
    fireEvent.click(dialog.getByRole("button", { name: "Next" }));
  };
  const field = (dialog: Dialog) => dialog.getByRole<HTMLTextAreaElement>("textbox", { name: /Prompts/ });
  const type = (dialog: Dialog, value: string) => fireEvent.change(field(dialog), { target: { value } });

  it("asks for a name and a format, then the prompts, and starts", async () => {
    vi.mocked(startCustom).mockResolvedValue({ place: 1 });
    const dialog = await open();
    expect(dialog.getAllByRole("radio")).toHaveLength(5);
    await expectAccessible();
    next(dialog, "Summer", /Passport stamps/);
    expect(document.activeElement).toBe(field(dialog));
    type(dialog, "By the sea\n\nA gift");
    expect(dialog.getByText("2 of 12")).toBeTruthy();
    await expectAccessible();
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(startCustom).toHaveBeenCalledExactlyOnceWith(2026, { name: "Summer", format: "STAMPS", prompts: "By the sea\n\nA gift" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays on the first step without a name", async () => {
    const dialog = await open();
    next(dialog, " ");
    expect(dialog.getByText("Enter a name.")).toBeTruthy();
    expect(document.activeElement).toBe(dialog.getByRole("textbox", { name: /Name/ }));
  });

  it("takes no more lines than the format does", async () => {
    const dialog = await open();
    next(dialog, "Summer", /Name tags/);
    type(dialog, lines(9));
    expect(fireEvent.keyDown(field(dialog), { key: "Enter" })).toBe(true);
    type(dialog, lines(10));
    expect(fireEvent.keyDown(field(dialog), { key: "Enter" })).toBe(false);
    type(dialog, `${lines(10)}\n`);
    expect(field(dialog).value).toBe(lines(10));
    type(dialog, "");
    type(dialog, lines(14));
    expect(field(dialog).value).toBe(lines(10));
    expect(dialog.getByText("Only the first 10 fit, so the rest were left out.")).toBeTruthy();
  });

  it("keeps what was written when going back to a smaller format, and says it's too much", async () => {
    const dialog = await open();
    next(dialog, "Summer", /Checklist/);
    type(dialog, lines(12));
    fireEvent.click(dialog.getByRole("button", { name: "Name and format" }));
    expect(dialog.getByRole<HTMLInputElement>("textbox", { name: /Name/ }).value).toBe("Summer");
    next(dialog, "Summer", /Name tags/);
    expect(field(dialog).value).toBe(lines(12));
    expect(dialog.getByText("This format takes 10 prompts. You have 12.")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    expect(startCustom).not.toHaveBeenCalled();
  });

  it("asks for every square of a bingo", async () => {
    const dialog = await open();
    next(dialog, "Summer", /Bingo card/);
    type(dialog, lines(20));
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    expect(dialog.getByText("A bingo needs 24 prompts. You have 20.")).toBeTruthy();
    expect(startCustom).not.toHaveBeenCalled();
  });

  it("keeps what was typed when the server refuses it, and says where", async () => {
    vi.mocked(startCustom).mockResolvedValue({ error: "Enter another name.", field: "name" });
    const dialog = await open();
    next(dialog);
    type(dialog, "A gift");
    fireEvent.click(dialog.getByRole("button", { name: "Start" }));
    expect(await dialog.findByText("Enter another name.")).toBeTruthy();
    await waitFor(() => expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Next" }).disabled).toBe(false));
    next(dialog);
    expect(field(dialog).value).toBe("A gift");
  });

  it("offers another only once the year's are full, and lists them by name", () => {
    const { rerender } = render(<PickChallenge year={2026} challenges={[custom("c1", "Summer")]} tropeGenres={[]} />);
    expect(screen.getByRole("link", { name: "Summer 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/2");
    expect(screen.queryByRole("button", { name: /Custom challenge/ })).toBeNull();
    expect(screen.getByText("In progress")).toBeTruthy();
    rerender(<PickChallenge year={2026} challenges={[custom("c1", "Summer", true)]} tropeGenres={[]} />);
    expect(screen.getByRole("button", { name: "Custom challenge Start" })).toBeTruthy();
    rerender(<PickChallenge year={2026} challenges={[custom("c1", "Summer")]} tropeGenres={[]} isPast />);
    expect(screen.getByRole("link", { name: "Summer 0 of 1" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

it("starts no more of those that add a line once the page is full", async () => {
  const tropes = Array.from({ length: 12 }, (_, index) => ({ id: `t${index}`, kind: "TROPES" as const, look: "COVERS" as const, genre: `Genre ${index}`, squares: [{ place: 1, asks: "First Love", read: null }], filled: 0 }));
  render(<PickChallenge year={2026} challenges={tropes} tropeGenres={GENRES} />);
  expect(screen.getAllByText("Page is full")).toHaveLength(3);
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Alphabet challenge Start", "Author challenge Start", "Genre challenge Start"]);
  await expectAccessible();
});
