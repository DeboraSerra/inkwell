import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { GenresChallenge } from "@/components/pages/journal/challenges/genres/GenresChallenge";
import { loadSuggestions, removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ loadSuggestions: vi.fn(), removeChallenge: vi.fn() }));

const NAMES = ["Horror", "War", ...Array.from({ length: 10 }, (_, index) => `Genre ${index}`)];
const genres = (filled: number): Challenge => ({
  id: "c2",
  kind: "GENRES",
  look: "COVERS",
  genre: "",
  squares: NAMES.map((asks, index) => ({
    place: index + 1,
    asks,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null, ended: { date: new Date("2026-05-12"), precision: "DAY" as const } } : null,
  })),
  filled,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(removeChallenge).mockResolvedValue({});
  vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [] });
});

it.each([0, 1, 12])("shows its stamps with %i filled", async (filled) => {
  render(<GenresChallenge year={2026} challenge={genres(filled)} />);
  expect(screen.getByText(`${filled} of 12 genres`)).toBeTruthy();
  expect(screen.queryAllByRole("button", { name: /: empty$/ }).length + filled).toBe(12);
  await expectAccessible();
}, 10_000);

it("shows a filled stamp's book with its cover", async () => {
  render(<GenresChallenge year={2026} challenge={genres(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "Horror: Book 0" }));
  const info = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(info).getByRole("link", { name: "Book 0" }).getAttribute("href")).toBe("/books/b0");
  expect(info.querySelectorAll("img")).toHaveLength(1);
  expect(loadSuggestions).not.toHaveBeenCalled();
});

it("says when nothing in the TBR fits an empty one", async () => {
  render(<GenresChallenge year={2026} challenge={genres(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "War: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for War yet" }));
  expect(await info.findByText("Nothing in your TBR is War.")).toBeTruthy();
  expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c2", 2);
  await expectAccessible();
});

it("ends in fireworks once every stamp is filled, and only then", async () => {
  const page = (filled: number) => (
    <PageStateProvider state='shown'>
      <GenresChallenge year={2026} challenge={genres(filled)} />
    </PageStateProvider>
  );
  const { container, rerender } = render(page(11));
  expect(container.querySelector("canvas")).toBeNull();
  rerender(page(12));
  await waitFor(() => expect(container.querySelector("[data-celebration=playing]")).toBeTruthy());
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("is removed after asking", async () => {
  render(<GenresChallenge year={2026} challenge={genres(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the genre challenge" }));
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c2"));
});

it("goes straight back to all the challenges", () => {
  render(<GenresChallenge year={2026} challenge={genres(0)} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});

it("stamps the day the book was finished", () => {
  render(<GenresChallenge year={2026} challenge={genres(1)} />);
  expect(screen.getAllByText("12 May 26")).toHaveLength(1);
});
