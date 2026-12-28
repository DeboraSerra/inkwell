import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PickChallenge } from "@/components/pages/journal/challenges/PickChallenge";
import { startChallenge } from "@/server/challenges/challenge.controller";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/challenges/challenge.controller", () => ({ startChallenge: vi.fn() }));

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
});
