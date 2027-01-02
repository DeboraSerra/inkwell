import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SquareInfo } from "@/components/common/SquareInfo";
import { BookList } from "@/components/common/BookList";
import { ReviewLinksProvider } from "@/components/contexts/ReviewLinksContext";
import { MonthChoice } from "@/components/pages/journal/favorites/MonthChoice";
import { MonthBook } from "@/components/pages/journal/matrix/MonthBook";
import { BookSquare } from "@/components/pages/journal/series/BookSquare";
import { Popover } from "@/components/ui/popover";

vi.mock("@/server/favorites/favorites.controller", () => ({ pickMonthBook: vi.fn() }));
vi.mock("@/server/challenges/challenge.controller", () => ({}));

const BOOK = { id: "b1", readId: "r1", title: "Emma", coverUrl: null };
const SQUARE = { place: 0, asks: "A", read: { id: "r1", bookId: "b1", title: "Emma", coverUrl: null } };

it.each([
  ["a month's covers", <BookList key='list' title='May' books={[BOOK]} />],
  ["a challenge", <SquareInfo key='square' challengeId='c1' square={SQUARE as never} isCover={false} nothing='' />],
  ["the matrix", <MonthBook key='matrix' month={5} book={BOOK} />],
  ["the book of the month", <MonthChoice key='pick' year={2026} favorite={{ month: 5, pick: BOOK, books: [BOOK] }} isCompared={false} onDone={vi.fn()} />],
])("opens the review from %s in the journal, and the book elsewhere", (_, content) => {
  const show = (year: number | null) => <ReviewLinksProvider year={year}><Popover open>{content.key === "list" ? content : <div>{content}</div>}</Popover></ReviewLinksProvider>;
  const { rerender } = render(show(2026));
  const href = () => screen.getByRole("link", { name: "Emma" }).getAttribute("href");
  expect(href()).toBe("/journal/2026/reviews/r1");
  rerender(show(null));
  expect(href()).toBe("/books/b1");
});

it("opens the review from a series, or the book when it isn't finished", async () => {
  const square = { id: "b1", title: "Emma", square: 1, paint: "now" as const, isInk: true, note: "Finished in 2026", readId: "r1" };
  const { rerender } = render(<ReviewLinksProvider year={2026}><BookSquare book={square} /></ReviewLinksProvider>);
  fireEvent.click(screen.getByRole("button", { name: /^Book 1/ }));
  expect((await screen.findByRole("button", { name: "Open review" })).getAttribute("href")).toBe("/journal/2026/reviews/r1");
  rerender(<ReviewLinksProvider year={2026}><BookSquare book={{ ...square, readId: undefined }} /></ReviewLinksProvider>);
  expect(screen.getByRole("button", { name: "Open book" }).getAttribute("href")).toBe("/books/b1");
});
