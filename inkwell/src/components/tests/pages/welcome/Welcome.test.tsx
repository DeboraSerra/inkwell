import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Welcome } from "@/components/pages/welcome";
import { expectAccessible } from "../../a11y";

const books = Array.from({ length: 56 }, (_, index) => ({ id: `${index}`, title: `Book ${index}`, authors: ["Ann", "Bo"], coverUrl: null, pageCount: 300, publishedYear: 2013, length: null, genre: "Fantasy", trope: null, tags: ["magic", "found family"], description: `The story of book ${index}.` }));

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/font/google", () => ({ Caveat: () => ({ variable: "font-caveat" }) }));
// As in any browser, but not in this one.
Element.prototype.scrollIntoView ??= () => {};

const withoutMotion = () =>
  vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => ({ matches: query.includes("reduced-motion"), addEventListener: () => {}, removeEventListener: () => {} }) as never);

it("shows the library, with a room of its own for a tall window", async () => {
  const { container } = render(<Welcome books={books} />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Inkwell");
  expect(screen.getByRole("img", { name: /library at night/ }).getAttribute("srcset")).toContain("objects.jpg");
  expect(container.querySelector("source")?.getAttribute("srcset")).toContain("shelves-tall.jpg");
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "Create an account" }).getAttribute("href")).toBe("/login?new=1");
  await expectAccessible();
});

it("stops what moves, and starts it again", async () => {
  const user = userEvent.setup();
  render(<Welcome books={[]} />);
  const room = screen.getByRole("main");
  expect(room.dataset.paused).toBeUndefined();
  await user.click(screen.getByRole("button", { name: "Pause the movement" }));
  expect(room.dataset.paused).toBe("true");
  await user.click(screen.getByRole("button", { name: "Play the movement" }));
  expect(room.dataset.paused).toBeUndefined();
});

it("has a closed journal by the window of each room", () => {
  render(<Welcome books={[]} />);
  const journals = screen.getAllByRole("button", { name: "Open the example reading journal" });
  expect(journals.map((journal) => journal.querySelector("img")?.getAttribute("src"))).toEqual(["/assets/library/journal.webp", "/assets/library/journal-sill.webp"]);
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
  withoutMotion();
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

it("opens the journal to its contents, only to look at, and puts it back", async () => {
  withoutMotion();
  const user = userEvent.setup();
  render(<Welcome books={[]} />);
  const [place] = screen.getAllByRole("button", { name: "Open the example reading journal" });
  await user.click(place);
  const journal = await screen.findByRole("dialog", { name: "An example reading journal" }, { timeout: 10_000 });
  await within(journal).findByRole("heading", { level: 1, name: "Contents" });
  await user.click(within(journal).getAllByRole("button", { name: "Next: Welcome to Inkwell" })[0]);
  // The next one, not the one after it.
  await within(journal).findByRole("heading", { level: 1, name: "Welcome to Inkwell" });
  await user.keyboard("{ArrowRight}");
  await waitFor(() => expect(within(journal).queryByRole("heading", { level: 1, name: "Welcome to Inkwell" })).toBeNull());
  expect(push).not.toHaveBeenCalled();
  expect(globalThis.location.hash).toBe("");
  for (const name of [/^Save pages/, /^Close notebook/, /^Remove/, /^Edit/]) expect(within(journal).queryByRole("button", { name })).toBeNull();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(place);
}, 20_000);
