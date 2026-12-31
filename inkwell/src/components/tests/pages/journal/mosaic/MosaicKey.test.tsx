import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { MosaicKey } from "@/components/pages/journal/mosaic/MosaicKey";
import { expectAccessible } from "../../../a11y";

const lines = (name: string) => within(screen.getByRole("region", { name })).getAllByRole("listitem").map((line) => line.textContent);

it("lists every band of each triangle, and says which one it is", async () => {
  render(<MosaicKey genres={["Romance", "Fantasy"]} />);
  const months = lines("1. Month finished, the left triangle");
  expect([months.length, months[0], months[11]]).toEqual([12, "January", "December"]);
  const days = lines("2. Days it took, the top triangle");
  expect([days.length, days[0], days[1], days[11]]).toEqual([12, "1 day", "2 days", "12 or more"]);
  expect(lines("3. Pages, the right triangle")).toEqual(["Up to 100", "101–150", "151–200", "201–250", "251–300", "301–350", "351–400", "401–450", "Over 450"]);
  expect(lines("4. Genre, the bottom triangle")).toEqual(["Romance", "Fantasy", "Other"]);
  const unknown = screen.getByText(/Not known/).closest("p");
  expect(unknown?.textContent).toBe("1–4. Not known, in any triangle");
  expect(unknown?.querySelector("span")?.style.backgroundColor).toBe("var(--mosaic-unknown)");
  await expectAccessible();
});

it("keeps the last color for the other genres, however many there are", () => {
  render(<MosaicKey genres={[]} />);
  const other = screen.getByText("Other").querySelector("span");
  expect(other?.style.backgroundColor).toBe("var(--mosaic-genre-10)");
});

it.each(["Month", "Days", "Pages", "Genre"])("says which triangle is %s, on a tap too", async (name) => {
  render(<MosaicKey genres={[]} />);
  const triangle = screen.getByRole("button", { name: new RegExp(String.raw`^\d\. ${name}$`) });
  expect(screen.queryByText(name, { exact: true, selector: "[data-slot=tooltip-content]" })).toBeNull();
  fireEvent.pointerDown(triangle, { pointerType: "touch" });
  fireEvent.click(triangle);
  expect(await screen.findByText(name, { exact: true, selector: "[data-slot=tooltip-content]" })).toBeTruthy();
  await expectAccessible();
});
