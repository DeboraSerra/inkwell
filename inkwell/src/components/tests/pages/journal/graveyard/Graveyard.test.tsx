import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { Graveyard } from "@/components/pages/journal/graveyard/Graveyard";
import type { Grave } from "@/types/graveyard.type";
import { expectAccessible } from "../../../a11y";

const grave = (title: string, fields: Partial<Grave> = {}): Grave => ({ id: title, bookId: title.toLowerCase(), title, dates: null, percent: null, ...fields });

it("has a stone for each book, which opens it", async () => {
  render(<Graveyard year={2026} graves={[grave("Ulysses", { dates: "1 Feb – 4 Feb", percent: 0 }), grave("Verity")]} />);
  const stones = within(screen.getByRole("list", { name: "Graves" })).getAllByRole("link");
  expect(stones.map((stone) => stone.getAttribute("href"))).toEqual(["/books/ulysses", "/books/verity"]);
  expect(screen.getByRole("link", { name: "Ulysses 1 Feb – 4 Feb stopped at 0%" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Verity dates unknown" }).textContent).toContain("? – ?");
  await expectAccessible();
});

it("says when no book was given up on", async () => {
  render(<Graveyard year={2026} graves={[]} />);
  expect(screen.getByText(/^Nothing rests here/)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  await expectAccessible();
});
