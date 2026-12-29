import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { Graveyard } from "@/components/pages/journal/graveyard/Graveyard";
import { saveEpitaph } from "@/server/graveyard/graveyard.controller";
import type { Grave } from "@/types/graveyard.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/graveyard/graveyard.controller", () => ({ saveEpitaph: vi.fn() }));

const grave = (title: string, fields: Partial<Grave> = {}) =>
  ({ id: `read-${title}`, bookId: title.toLowerCase(), title, dates: null, percent: null, epitaph: null, ...fields }) as Grave;
const ULYSSES = grave("Ulysses", { dates: "1 Feb – 4 Feb", percent: 0, epitaph: "Yes, no." });

const open = async (name: RegExp) => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name }));
  return { user, dialog: within(await screen.findByRole("dialog")) };
};

beforeEach(() => {
  vi.mocked(saveEpitaph).mockReset().mockResolvedValue({});
});

it("has a stone for each book, with its epitaph", async () => {
  render(<Graveyard year={2026} graves={[ULYSSES, grave("Verity")]} />);
  expect(within(screen.getByRole("list", { name: "Graves" })).getAllByRole("button")).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Ulysses 1 Feb – 4 Feb stopped at 0% “Yes, no.”" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Verity dates unknown" }).textContent).toContain("? – ?");
  await expectAccessible();
});

it("writes an epitaph, and goes back to its stone", async () => {
  render(<Graveyard year={2026} graves={[ULYSSES, grave("Verity")]} />);
  const { user, dialog } = await open(/^Verity/);
  expect(dialog.getByRole("link", { name: "Go to the book" }).getAttribute("href")).toBe("/books/verity");
  expect(dialog.queryByText(/Leave it blank/)).toBeNull();
  await expectAccessible();
  await user.type(dialog.getByRole("textbox", { name: "Epitaph" }), "Not today.{Enter}");
  expect(saveEpitaph).toHaveBeenCalledWith("read-Verity", "Not today.");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Verity/ })));
});

it("counts the characters as they're typed", async () => {
  render(<Graveyard year={2026} graves={[ULYSSES]} />);
  const { user, dialog } = await open(/^Ulysses/);
  const field = dialog.getByRole("textbox", { name: "Epitaph" });
  expect(dialog.getByText(/^8\/60/)).toBeTruthy();
  await user.type(field, " Never. ");
  expect(dialog.getByText(/^15\/60/)).toBeTruthy();
  await user.clear(field);
  expect(dialog.getByText(/^0\/60/)).toBeTruthy();
});

it("removes one left blank", async () => {
  render(<Graveyard year={2025} graves={[ULYSSES]} />);
  const { user, dialog } = await open(/^Ulysses/);
  const field = dialog.getByRole<HTMLInputElement>("textbox", { name: "Epitaph" });
  expect(field.value).toBe("Yes, no.");
  await user.clear(field);
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(saveEpitaph).toHaveBeenCalledWith("read-Ulysses", "");
});

it("keeps what was typed when it can't be saved", async () => {
  vi.mocked(saveEpitaph).mockResolvedValue({ error: "Use at most 60 characters." });
  render(<Graveyard year={2026} graves={[grave("Verity")]} />);
  const { user, dialog } = await open(/^Verity/);
  const field = dialog.getByRole<HTMLInputElement>("textbox", { name: "Epitaph" });
  await user.type(field, "Too long{Enter}");
  expect(await dialog.findByText("Use at most 60 characters.")).toBeTruthy();
  expect(field.value).toBe("Too long");
});

it("says when no book was given up on", async () => {
  render(<Graveyard year={2026} graves={[]} />);
  expect(screen.getByText(/^Nothing rests here/)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  await expectAccessible();
});
