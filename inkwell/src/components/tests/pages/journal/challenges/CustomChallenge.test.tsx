import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { CustomChallenge } from "@/components/pages/journal/challenges/custom/CustomChallenge";
import { changeSquareBook, loadSquareChoices, loadSuggestions, removeChallenge } from "@/server/challenges/challenge.controller";
import type { Challenge } from "@/types/challenges.type";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/challenges/challenge.controller", () => ({ changeSquareBook: vi.fn(), loadSquareChoices: vi.fn(), loadSuggestions: vi.fn(), removeChallenge: vi.fn() }));

const PROMPTS = ["By the sea", "A gift", "Recommended by a friend I met on a very long trip", "Made me cry"];
const custom = (filled: number, count = PROMPTS.length): Challenge => ({
  id: "c2",
  kind: "CUSTOM",
  look: "COVERS",
  genre: "",
  name: "Summer",
  squares: PROMPTS.slice(0, count).map((asks, index) => ({
    place: index + 1,
    asks,
    read: index < filled ? { id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, coverUrl: null } : null,
  })),
  filled,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(removeChallenge).mockResolvedValue({});
  vi.mocked(changeSquareBook).mockResolvedValue({});
  vi.mocked(loadSquareChoices).mockResolvedValue({ choices: [{ id: "r8", title: "Emma", authors: ["Jane Austen"], coverUrl: null, isFitting: false }] });
});

it.each([0, 1, 4])("shows its checklist with %i done", async (filled) => {
  const { container } = render(<CustomChallenge year={2026} challenge={custom(filled)} />);
  expect(screen.getByText(`${filled} of 4 books`)).toBeTruthy();
  expect(container.querySelectorAll("ol svg.lucide-check")).toHaveLength(filled);
  await expectAccessible();
}, 10_000);

it("takes a finished book for an empty prompt, with nothing suggested", async () => {
  render(<CustomChallenge year={2026} challenge={custom(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "A gift: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for “A gift” yet" }));
  fireEvent.click(await info.findByRole("radio", { name: /Emma/ }));
  expect(info.getByText("You can change it later, as often as you like.")).toBeTruthy();
  expect(info.queryByRole("tab")).toBeNull();
  await expectAccessible();
  fireEvent.click(info.getByRole("button", { name: "Add" }));
  await waitFor(() => expect(changeSquareBook).toHaveBeenCalledExactlyOnceWith("c2", 2, "r8"));
  expect(loadSuggestions).not.toHaveBeenCalled();
});

it("takes a chosen book out", async () => {
  render(<CustomChallenge year={2026} challenge={custom(1)} />);
  fireEvent.click(screen.getByRole("button", { name: "By the sea: Book 0" }));
  const info = within(await screen.findByRole("dialog", { name: "Book 0" }));
  expect(info.getByRole("link", { name: "Book 0" }).getAttribute("href")).toBe("/books/b0");
  fireEvent.click(info.getByRole("button", { name: "Change book" }));
  fireEvent.click(await info.findByRole("radio", { name: "Take its book out" }));
  expect(info.queryByText(/seems to fit/)).toBeNull();
  fireEvent.click(info.getByRole("button", { name: "Change" }));
  await waitFor(() => expect(changeSquareBook).toHaveBeenCalledExactlyOnceWith("c2", 1, null));
});

it("says when there's no finished book left", async () => {
  vi.mocked(loadSquareChoices).mockResolvedValue({ choices: [] });
  render(<CustomChallenge year={2026} challenge={custom(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "A gift: empty" }));
  expect(await screen.findByText("No finished book left to add this year.")).toBeTruthy();
});

it("is only to look at in a past year", async () => {
  render(<CustomChallenge year={2025} challenge={custom(1)} isPast />);
  expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "A gift: empty" }));
  expect(await screen.findByRole("dialog", { name: "No book for “A gift”" })).toBeTruthy();
  expect(loadSquareChoices).not.toHaveBeenCalled();
});

it("ends in fireworks once it's all done, even with one prompt", async () => {
  const { container } = render(
    <PageStateProvider state='shown'>
      <CustomChallenge year={2026} challenge={custom(1, 1)} />
    </PageStateProvider>,
  );
  expect(screen.getByText("1 of 1 book")).toBeTruthy();
  await waitFor(() => expect(container.querySelector("[data-celebration=playing]")).toBeTruthy());
});

it("is removed after saying what's lost", async () => {
  render(<CustomChallenge year={2026} challenge={custom(0)} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove the custom challenge" }));
  expect(await screen.findByText(/Its page and what you wrote are deleted/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));
  await waitFor(() => expect(removeChallenge).toHaveBeenCalledExactlyOnceWith("c2"));
});

it.each(["PHOTOS", "STAMPS", "TAGS", "BINGO"] as const)("is drawn as %s, with its own popup", async (format) => {
  render(<CustomChallenge year={2026} challenge={{ ...custom(1), format, shape: format === "BINGO" ? "CAT" : null }} />);
  expect(screen.getByRole("button", { name: "By the sea: Book 0" })).toBeTruthy();
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "A gift: empty" }));
  const info = within(await screen.findByRole("dialog", { name: "No book for “A gift” yet" }));
  expect(await info.findByRole("radio", { name: /Emma/ })).toBeTruthy();
  expect(info.queryByRole("tab")).toBeNull();
  expect(loadSuggestions).not.toHaveBeenCalled();
});
