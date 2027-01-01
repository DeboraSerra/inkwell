import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AuthorTracker } from "@/components/pages/journal/authors/AuthorTracker";
import { expectAccessible } from "../../../a11y";

const prepareShelf = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-books-context", () => ({ useBooksContext: () => ({ prepareShelf }) }));

const book = (id: string, title: string) => ({ id, title, coverUrl: null });

it("has a drawer for each author read, with those finished and those on the TBR", async () => {
  render(<AuthorTracker year={2026} current={2026} rows={[{ name: "Ann Lee", count: 2, finished: [book("b1", "Dune"), book("b2", "Emma")], tbr: [book("b3", "Ubik")] }, { name: "Bo Kim", count: 1, finished: [book("b4", "Kim")], tbr: [] }]} />);
  expect(screen.getAllByRole("button").map((drawer) => drawer.textContent)).toEqual(["Ann Lee 2", "Bo Kim 1"]);
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "Ann Lee 2" }));
  const ann = within(await screen.findByRole("dialog", { name: "Ann Lee" }));
  expect(ann.getByText("2 books finished in 2026")).toBeTruthy();
  expect(within(ann.getByRole("list", { name: "Ann Lee: Finished" })).getByRole("link", { name: "Dune" }).getAttribute("href")).toBe("/books/b1");
  expect(within(ann.getByRole("list", { name: "Ann Lee: TBR" })).getAllByRole("link").map((link) => link.textContent)).toEqual(["Ubik"]);
  await expectAccessible();
  fireEvent.click(screen.getByRole("button", { name: "Bo Kim 1" }));
  expect(within(await screen.findByRole("dialog", { name: "Bo Kim" })).queryByText(/^TBR/)).toBeNull();
});

it("has only the names and numbers of those that don't fit, each opening their books on the Owned shelf", async () => {
  render(<AuthorTracker year={2026} current={2026} rows={Array.from({ length: 19 }, (_, index) => ({ name: `Author ${index}`, count: index < 18 ? 2 : 1, finished: [book(`b${index}`, "Dune")], tbr: [] }))} />);
  fireEvent.click(screen.getByRole("button", { name: "Other 2" }));
  const links = within(await screen.findByRole("dialog", { name: "2 other authors" })).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual(["Author 17 2 books", "Author 18 1 book"]);
  expect(links[0].getAttribute("href")).toBe("/books/shelves?shelf=owned");
  await expectAccessible();
  fireEvent.click(links[0]);
  expect(prepareShelf).toHaveBeenCalledWith({ shelf: "owned", formats: [], search: "Author 17" });
});

it("says when nothing was finished", () => {
  render(<AuthorTracker year={2020} current={2026} rows={[]} />);
  expect(screen.getByText("No books finished in 2020.")).toBeTruthy();
});
