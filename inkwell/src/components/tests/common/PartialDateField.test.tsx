import { PartialDateField } from "@/components/common/FormFields/PartialDateField";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { expectAccessible } from "../a11y";

const part = (label: string) =>
  within(screen.getByRole("group", { name: "Started" })).getByLabelText(
    label,
  ) as HTMLInputElement;
const show = (values?: Record<string, string>) =>
  render(<PartialDateField name='started' legend='Started' values={values} />);

describe("PartialDateField", () => {
  it("has day, month and year inputs named after the field", async () => {
    show({ startedDay: "5", startedMonth: "3", startedYear: "2026" });
    expect(
      [part("Day"), part("Month"), part("Year")].map(
        ({ name, value }) => `${name}=${value}`,
      ),
    ).toEqual(["startedDay=5", "startedMonth=3", "startedYear=2026"]);
    await expectAccessible();
  });

  it("can hide the parts' labels, keeping their names, and shows an error under them", async () => {
    render(
      <PartialDateField
        name='started'
        legend='Started'
        hidePartLabels
        error='Enter the day.'
      />,
    );
    expect(screen.getByText("Day").className).toContain("sr-only");
    expect(part("Day").getAttribute("aria-invalid")).toBe("true");
    expect(
      screen.getAllByRole("textbox", { description: "Enter the day." }),
    ).toHaveLength(3);
    await expectAccessible();
  });

  it("keeps only digits, up to each part's length", async () => {
    show();
    await userEvent.type(part("Year"), "2a0b26 7");
    expect(part("Year").value).toBe("2026");
  });

  it("moves to the next part once a part is complete", async () => {
    show();
    await userEvent.type(part("Day"), "05");
    expect(document.activeElement).toBe(part("Month"));
    await userEvent.type(part("Month"), "3");
    expect(document.activeElement).toBe(part("Year"));
  });

  it("waits for a second digit when one could follow", async () => {
    show();
    await userEvent.type(part("Day"), "1");
    expect(document.activeElement).toBe(part("Day"));
  });

  it("moves on at a separator", async () => {
    show();
    await userEvent.type(part("Day"), "1/");
    expect(part("Day").value).toBe("1");
    expect(document.activeElement).toBe(part("Month"));
  });

  it("goes back a part on Backspace in an empty part", async () => {
    show({ startedDay: "12" });
    await userEvent.click(part("Month"));
    await userEvent.keyboard("{Backspace}");
    expect(document.activeElement).toBe(part("Day"));
  });

  it("splits a pasted date across the parts", () => {
    show();
    fireEvent.paste(part("Day"), {
      clipboardData: { getData: () => "05/03/2026" },
    });
    expect([
      part("Day").value,
      part("Month").value,
      part("Year").value,
    ]).toEqual(["05", "03", "2026"]);
    expect(document.activeElement).toBe(part("Year"));
  });

  it("fills all three parts from the calendar, which opens on the typed date", async () => {
    const user = userEvent.setup();
    show({ startedDay: "5", startedMonth: "3", startedYear: "2026" });
    await user.click(
      screen.getByRole("button", { name: "Pick started from a calendar" }),
    );
    const grid = await screen.findByRole("grid");
    const selected = within(grid).getByRole("gridcell", { selected: true });
    expect(selected.textContent).toBe("5");
    expect(screen.getByRole("combobox", { name: /month/i })).toHaveProperty(
      "value",
      "2",
    );
    await expectAccessible();
    await user.click(within(grid).getByRole("button", { name: /March 12/ }));
    expect([
      part("Day").value,
      part("Month").value,
      part("Year").value,
    ]).toEqual(["12", "03", "2026"]);
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("opens on today's month when no full date is typed, and still takes a year alone", async () => {
    const user = userEvent.setup();
    show({ startedYear: "2020" });
    await user.click(
      screen.getByRole("button", { name: "Pick started from a calendar" }),
    );
    const grid = await screen.findByRole("grid");
    expect(within(grid).queryByRole("gridcell", { selected: true })).toBeNull();
    await user.keyboard("{Escape}");
    expect(part("Year").value).toBe("2020");
  });

  it("lets no future day be picked", async () => {
    const user = userEvent.setup();
    show();
    await user.click(
      screen.getByRole("button", { name: "Pick started from a calendar" }),
    );
    const grid = await screen.findByRole("grid");
    const today = new Date();
    const days = within(grid)
      .getAllByRole("gridcell")
      .filter((cell) => cell.getAttribute("data-outside") === null);
    for (const cell of days) {
      const day = Number(cell.textContent);
      const button = within(cell).queryByRole("button");
      expect(button?.hasAttribute("disabled") ?? true).toBe(
        day > today.getDate(),
      );
    }
  });
});
