import { YearGoals } from "@/components/pages/settings/Dashboard/YearGoals";
import { toast } from "@/components/ui/toast";
import { saveGoals } from "@/server/goals/goal.controller";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/goals/goal.controller", () => ({ saveGoals: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const goals = { year: 24, month: null, day: 10 };
const field = (name: string) =>
  screen.getByRole<HTMLInputElement>("textbox", { name });
const edit = (year = 2026) =>
  screen.getByRole("button", { name: `Edit ${year} goals` });
const rows = () =>
  screen.getAllByRole("listitem").map((row) => row.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveGoals).mockResolvedValue({});
});

describe("YearGoals", () => {
  it("shows the goals, with no fields until it's edited", () => {
    render(<YearGoals year={2026} goals={goals} />);
    expect(rows()).toEqual([
      "Books per year: 24",
      "Books per month: Not set",
      "Percentage per day: 10",
    ]);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("edits only the year picked, then shows it again", async () => {
    render(
      <>
        <YearGoals year={2026} goals={goals} />
        <YearGoals year={2027} goals={{ year: null, month: null, day: null }} />
      </>,
    );
    await userEvent.click(edit(2027));
    expect(screen.getAllByRole("textbox")).toHaveLength(3);
    for (const input of screen.getAllByRole("textbox"))
      expect(input.hasAttribute("data-1p-ignore")).toBe(true);
    expect(edit(2026)).toBeTruthy();
    expect(document.activeElement).toBe(field("Books per year: 2027"));
    await expectAccessible();
    await userEvent.keyboard("30");
    await userEvent.type(field("Books per month: 2027"), "3{Enter}");
    expect(saveGoals).toHaveBeenCalledWith(2027, {
      year: "30",
      month: "3",
      day: "",
    });
    expect(toast.add).toHaveBeenCalledWith({
      description: "Your 2027 goals are saved.",
    });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(edit(2027));
  });

  it("changes nothing when it's cancelled", async () => {
    render(<YearGoals year={2026} goals={goals} />);
    await userEvent.click(edit());
    await userEvent.type(field("Books per year: 2026"), "5");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(saveGoals).not.toHaveBeenCalled();
    expect(rows()[0]).toBe("Books per year: 24");
    await userEvent.click(edit());
    expect(field("Books per year: 2026").value).toBe("24");
  });

  it("says which field is wrong and stays open", async () => {
    vi.mocked(saveGoals).mockResolvedValue({
      errors: { month: "Enter a whole number from 1 to 1000." },
    });
    render(<YearGoals year={2026} goals={goals} />);
    await userEvent.click(edit());
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const alert = await screen.findByRole("alert");
    expect(
      field("Books per month: 2026").getAttribute("aria-describedby"),
    ).toBe(alert.id);
    expect(
      field("Books per year: 2026").getAttribute("aria-invalid"),
    ).toBeNull();
    expect(toast.add).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("says when nothing could be read", async () => {
    vi.mocked(saveGoals).mockResolvedValue({
      error: "Reload the page and try again.",
    });
    render(<YearGoals year={2026} goals={goals} />);
    await userEvent.click(edit());
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Reload the page and try again.",
    );
  });
});
