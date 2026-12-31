import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { AuthorsChallenge } from "@/components/pages/journal/challenges/authors/AuthorsChallenge";
import { loadSuggestions, removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ loadSuggestions: vi.fn(), removeChallenge: vi.fn() }));

const NAMES = ["Ann Lee", "Bo Ek", ...Array.from({ length: 8 }, (_, index) => `Author ${index}`)];
const authors = (filled: number): Challenge => ({
  id: "c2",
  kind: "AUTHORS",
  look: "COVERS",
  genre: "",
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

it.each([0, 1, 10])("shows its name tags with %i filled", async (filled) => {
  render(<AuthorsChallenge year={2026} challenge={authors(filled)} />);
  expect(screen.getByText(`${filled} of 10 authors`)).toBeTruthy();
  expect(screen.queryAllByRole("button", { name: /: empty$/ }).length + filled).toBe(10);
  await expectAccessible();
}, 10_000);

it("shows a filled tag's book with its cover", async () => {
  render(<AuthorsChallenge year={2026} challenge={authors(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "Ann Lee: Book 0" }));
  const info = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(info).getByRole("link", { name: "Book 0" }).getAttribute("href")).toBe("/books/b0");
  expect(info.querySelectorAll("img")).toHaveLength(1);
  expect(loadSuggestions).not.toHaveBeenCalled();
});

it("says when nothing in the TBR fits an empty one", async () => {
  render(<AuthorsChallenge year={2026} challenge={authors(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "Bo Ek: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for Bo Ek yet" }));
  expect(await info.findByText("Nothing in your TBR is by Bo Ek.")).toBeTruthy();
  expect(loadSuggestions).toHaveBeenCalledExactlyOnceWith("c2", 2);
  await expectAccessible();
});

it("ends in fireworks once every tag is filled, and only then", async () => {
  const page = (filled: number) => (
    <PageStateProvider state='shown'>
      <AuthorsChallenge year={2026} challenge={authors(filled)} />
    </PageStateProvider>
  );
  const { container, rerender } = render(page(9));
  expect(container.querySelector("canvas")).toBeNull();
  rerender(page(10));
  await waitFor(() => expect(container.querySelector("[data-celebration=playing]")).toBeTruthy());
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("is removed after asking", async () => {
  render(<AuthorsChallenge year={2026} challenge={authors(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the author challenge" }));
  expect(removeChallenge).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c2"));
});

it("goes straight back to all the challenges", () => {
  render(<AuthorsChallenge year={2026} challenge={authors(0)} />);
  expect(screen.getByRole("button", { name: "All challenges" }).getAttribute("href")).toBe("/journal/2026/challenges");
});
