import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { Welcome } from "@/components/pages/welcome";
import { expectAccessible } from "../../a11y";

const books = Array.from({ length: 56 }, (_, index) => ({ id: `${index}`, title: `Book ${index}`, authors: ["Ann", "Bo"], coverUrl: null, pageCount: 300 }));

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
  expect(within(wide).getByText("Book 0, by Ann, Bo")).toBeTruthy();
});
