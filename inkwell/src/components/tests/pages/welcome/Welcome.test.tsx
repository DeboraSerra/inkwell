import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Welcome } from "@/components/pages/welcome";
import { expectAccessible } from "../../a11y";

const books = Array.from({ length: 56 }, (_, index) => ({ id: `${index}`, title: `Book ${index}`, authors: ["Ann", "Bo"], coverUrl: null, pageCount: 300, publishedYear: 2013, length: null, genre: "Fantasy", trope: null, tags: ["magic", "found family"], description: `The story of book ${index}.` }));

it("shows the library, with a room of its own for a tall window", async () => {
  const { container } = render(<Welcome books={books} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Inkwell");
  expect(screen.getByRole("img", { name: /library at night/ }).getAttribute("srcset")).toContain("objects.jpg");
  expect(container.querySelector("source")?.getAttribute("srcset")).toContain("shelves-tall.jpg");
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  await expectAccessible();
});

it("has a closed journal by the window of each room", () => {
  render(<Welcome books={[]} />);
  const journals = screen.getAllByRole("img", { name: /closed reading journal/ });
  expect(journals.map((image) => image.getAttribute("src"))).toEqual(["/assets/library/journal.webp", "/assets/library/journal-sill.webp"]);
});

it("names every book on the shelves, with its authors", () => {
  render(<Welcome books={books} />);
  const [wide, tall] = screen.getAllByRole("list", { name: "Books on the shelves" });
  expect(within(wide).getAllByRole("listitem")).toHaveLength(56);
  expect(within(tall).getAllByRole("listitem")).toHaveLength(14);
  expect(within(wide).getByRole("button", { name: "Book 0, by Ann, Bo" })).toBeTruthy();
});

it("opens a book to its details, and puts it back where it was", async () => {
  // With reduced motion there's no flight, which jsdom can't draw.
  vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => ({ matches: query.includes("reduced-motion"), addEventListener: () => {}, removeEventListener: () => {} }) as never);
  const user = userEvent.setup();
  render(<Welcome books={books} />);
  const place = screen.getAllByRole("button", { name: "Book 0, by Ann, Bo" })[0];
  await user.click(place);
  const book = await screen.findByRole("dialog", { name: "Book 0" });
  expect(within(book).getByText("The story of book 0.")).toBeTruthy();
  expect(within(book).getByText("Fantasy")).toBeTruthy();
  expect(within(book).queryByText("Trope")).toBeNull();
  expect(within(book).getByText("Magic, Found family")).toBeTruthy();
  expect(place.style.visibility).toBe("hidden");
  await expectAccessible();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(place.style.visibility).toBe("");
  expect(document.activeElement).toBe(place);
});
