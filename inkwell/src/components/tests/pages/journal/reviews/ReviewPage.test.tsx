import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ReviewPage } from "@/components/pages/journal/reviews/ReviewPage";
import type { Review } from "@/types/reviews.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/reviews/reviews.controller", () => ({ saveRatings: vi.fn(), saveReviewText: vi.fn() }));

const REVIEW: Review = { id: "r1", title: "Good Omens", authors: ["Terry Pratchett", "Neil Gaiman"], coverUrl: null, genre: "Fantasy", publishedYear: 1990, length: "412 pages", formats: ["EBOOK"], started: "3 Mar", finished: "14 Mar", rating: null, spice: null, text: null };
const details = () => Object.fromEntries(screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]));

it("has what's known of the book and of this read", async () => {
  render(<ReviewPage year={2026} current={2026} review={REVIEW} />);
  expect(details()).toEqual({ title: "Good Omens", author: "Terry Pratchett, Neil Gaiman", genre: "Fantasy", year: "1990", length: "412 pages", from: "3 Mar", to: "14 Mar", format: "Ebook. Change the format read" });
  await expectAccessible();
});

it("leaves blank what isn't known, and says so to a screen reader", async () => {
  render(<ReviewPage year={2026} current={2026} review={{ ...REVIEW, authors: [], genre: null, publishedYear: null, length: null, formats: [], started: null }} />);
  const { title, to, format, ...rest } = details();
  expect(format).toBe("Not known. Choose the format read");
  expect([title, to]).toEqual(["Good Omens", "14 Mar"]);
  expect(new Set(Object.values(rest))).toEqual(new Set(["not known"]));
  expect(screen.getAllByText("not known").every(({ className }) => className === "sr-only")).toBe(true);
  await expectAccessible();
});

it("says there's nothing to review in a year with no finished books", () => {
  render(<ReviewPage year={2026} current={2026} />);
  expect(screen.getByText("No books finished this year yet.")).toBeTruthy();
});

it("has its ratings under the cover, in words, and opens them to change", async () => {
  const { rerender, container } = render(<ReviewPage year={2026} current={2026} review={REVIEW} />);
  expect(screen.getByRole("button", { name: "Not rated. Rate it" })).toBeTruthy();
  // Only where the reader added it.
  expect(container.querySelector("[data-spice]")).toBeNull();
  rerender(<ReviewPage year={2026} current={2026} review={{ ...REVIEW, rating: 7, spice: 0 }} />);
  expect(container.querySelector("[data-spice='0']")).toBeTruthy();
  await expectAccessible();
  await userEvent.click(screen.getByRole("button", { name: "3 and a half stars, No spice. Change your rating" }));
  expect(screen.getByRole("dialog", { name: "Good Omens" })).toBeTruthy();
});
