import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { TbrTracker } from "@/components/pages/journal/tbr/TbrTracker";
import type { TbrMonth } from "@/types/tbr.type";
import { expectAccessible } from "../../../a11y";

const month = (initial: number, added: number, removed: number, isEstimate = false): TbrMonth => ({ initial, added, removed, total: initial + added - removed, isEstimate });
const cells = (name: string) => within(screen.getByRole("row", { name: new RegExp(`^${name}`) })).getAllByRole("cell").map((cell) => cell.textContent);

it("has a row for every month, those to come left empty, and says which are estimates", async () => {
  render(<TbrTracker tbr={[month(1298, 14, 9, true), month(1303, 0, 3), ...Array(10).fill(null)]} />);
  expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Month", "Initial", "Added", "Removed", "Total"]);
  expect(screen.getAllByRole("rowheader").map((header) => header.textContent).slice(0, 3)).toEqual(["January (estimated)", "February", "March"]);
  expect(screen.getAllByRole("rowheader")).toHaveLength(12);
  expect(cells("January")).toEqual(["1298", "14", "9", "1303"]);
  expect(cells("February")).toEqual(["1303", "0", "3", "1300"]);
  expect(cells("March")).toEqual(["", "", "", ""]);
  await expectAccessible();
});
