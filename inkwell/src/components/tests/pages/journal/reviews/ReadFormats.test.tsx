import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ReadFormats } from "@/components/pages/journal/reviews/ReadFormats";
import type { BookFormat } from "@/generated/prisma/enums";
import { saveRatings } from "@/server/reviews/reviews.controller";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/reviews/reviews.controller", () => ({ saveRatings: vi.fn(async () => ({})) }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const show = (formats: BookFormat[]) => render(<ReadFormats read={{ id: "r1", title: "Emma", rating: 7, spice: null, formats }} />);

// Each icon in order, and whether it's faded.
const icons = (container: HTMLElement) =>
  [...container.querySelectorAll("button > [aria-hidden]")].map((icon) => [icon.querySelector("svg")?.classList[1], icon.className.includes("text-muted-foreground")]);

it("shows the formats read, and changes them", async () => {
  show(["EBOOK"]);
  await expectAccessible();
  const button = screen.getByRole("button", { name: "Ebook. Change the format read" });
  await userEvent.click(button);
  expect(screen.getByRole("checkbox", { name: "Ebook" }).getAttribute("aria-checked")).toBe("true");
  await expectAccessible();
  await userEvent.click(screen.getByRole("checkbox", { name: "Ebook" }));
  await userEvent.click(screen.getByRole("checkbox", { name: "Audiobook" }));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(saveRatings).toHaveBeenCalledWith("r1", 7, null, ["AUDIO"]);
  await waitFor(() => expect(document.activeElement).toBe(button));
});

it("has those read first, and the others faded", () => {
  const { container } = show(["PHYSICAL", "AUDIO"]);
  expect(icons(container)).toEqual([["lucide-book", false], ["lucide-headphones", false], ["lucide-smartphone", true]]);
});

it("has them all faded while it isn't known", () => {
  const { container } = show([]);
  expect(icons(container).map(([, isFaded]) => isFaded)).toEqual([true, true, true]);
  expect(screen.getByRole("button", { name: "Not known. Choose the format read" })).toBeTruthy();
});
