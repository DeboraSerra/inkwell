import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { BingoChallenge } from "@/components/pages/journal/challenges/bingo/BingoChallenge";
import { BINGO_SHAPES } from "@/lib/bingo-shapes";
import { bingoSquares, PROMPTS } from "@/server/challenges/bingo.rules";
import { removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ removeChallenge: vi.fn() }));

const bingo = (filled: number): Challenge => ({
  id: "c4",
  kind: "BINGO",
  look: "COVERS",
  genre: "",
  shape: "CAT",
  squares: bingoSquares(PROMPTS.slice(0, 24).map(({ asks }) => asks)).map((square, index) => ({
    ...square,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null } : null,
  })),
  filled,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(removeChallenge).mockResolvedValue({});
});

it.each([0, 1, 24])("shows its card with %i filled, and the middle free", async (filled) => {
  render(<BingoChallenge year={2026} challenge={bingo(filled)} />);
  expect(screen.getByText(`${filled} of 24 squares`)).toBeTruthy();
  const squares = screen.getAllByRole("listitem").map(({ textContent }) => textContent);
  expect(squares).toHaveLength(25);
  expect(squares[12]).toBe("Free");
  expect(squares[0]).toBe(filled ? "A romance: Book 0" : "A romance");
  expect(squares.filter((text) => text?.includes(": Book")).length).toBe(filled);
  await expectAccessible();
}, 10_000);

it("marks every filled square with the card's own shape", () => {
  const { container, rerender } = render(<BingoChallenge year={2026} challenge={bingo(3)} />);
  const drawn = () => [...container.querySelectorAll("li path")].map((path) => path.getAttribute("d"));
  expect(drawn()).toEqual(Array(4).fill(BINGO_SHAPES.CAT.path));
  rerender(<BingoChallenge year={2026} challenge={{ ...bingo(1), shape: "STAR" }} />);
  expect(drawn()).toEqual(Array(2).fill(BINGO_SHAPES.STAR.path));
});

it("is removed after asking", async () => {
  render(<BingoChallenge year={2026} challenge={bingo(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the bingo challenge" }));
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c4"));
});

it("goes straight back to all the challenges", () => {
  render(<BingoChallenge year={2026} challenge={bingo(0)} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});
