import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { TropesChallenge } from "@/components/pages/journal/challenges/tropes/TropesChallenge";
import { loadSuggestions, removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ loadSuggestions: vi.fn(), removeChallenge: vi.fn() }));

const NAMES = ["Found Family", "First Love", ...Array.from({ length: 10 }, (_, index) => `Trope ${index}`)];
const tropes = (filled: number): Challenge => ({
  id: "c2",
  kind: "TROPES",
  look: "COVERS",
  genre: "Romance",
  squares: NAMES.map((asks, index) => ({
    place: index + 1,
    asks,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null } : null,
  })),
  filled,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(removeChallenge).mockResolvedValue({});
  vi.mocked(loadSuggestions).mockResolvedValue({ suggestions: [] });
});

it.each([0, 1, 12])("shows its photos with %i filled", async (filled) => {
  render(<TropesChallenge year={2026} challenge={tropes(filled)} />);
  expect(screen.getByText(`${filled} of 12 tropes`)).toBeTruthy();
  expect(screen.queryAllByRole("button", { name: /: empty$/ }).length + filled).toBe(12);
  await expectAccessible();
}, 10_000);

it("shows a filled photo's book with its cover", async () => {
  render(<TropesChallenge year={2026} challenge={tropes(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "Found Family: Book 0" }));
  const info = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(info).getByRole("link", { name: "Book 0" }).getAttribute("href")).toBe("/books/b0");
  expect(info.querySelectorAll("img")).toHaveLength(1);
  expect(loadSuggestions).not.toHaveBeenCalled();
});

it("says when nothing in the TBR fits an empty one", async () => {
  render(<TropesChallenge year={2026} challenge={tropes(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "First Love: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for First Love yet" }));
  expect(await info.findByText("Nothing in your TBR is Romance with First Love.")).toBeTruthy();
  expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c2", 2);
  await expectAccessible();
});

it("ends in fireworks once every trope is filled, and only then", async () => {
  const page = (filled: number) => (
    <PageStateProvider state='shown'>
      <TropesChallenge year={2026} challenge={tropes(filled)} />
    </PageStateProvider>
  );
  const { container, rerender } = render(page(11));
  expect(container.querySelector("canvas")).toBeNull();
  rerender(page(12));
  await waitFor(() => expect(container.querySelector("[data-celebration=playing]")).toBeTruthy());
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("is removed after asking", async () => {
  render(<TropesChallenge year={2026} challenge={tropes(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the Romance trope challenge" }));
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c2"));
});

it("goes straight back to all the challenges", () => {
  render(<TropesChallenge year={2026} challenge={tropes(0)} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});
