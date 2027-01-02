import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AvailableStats } from "@/components/pages/settings/Dashboard/AvailableStats";
import { toast } from "@/components/ui/toast";
import { setSectionShown } from "@/server/dashboard/dashboard.controller";
import { sectionChoices } from "@/server/dashboard/sections.rules";
import { expectAccessible } from "../../../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/dashboard/dashboard.controller", () => ({ setSectionShown: vi.fn() }));

const toggle = (name: string) => screen.getByRole("switch", { name });
const isOn = (name: string) => toggle(name).getAttribute("aria-checked") === "true";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(setSectionShown).mockResolvedValue({});
});

describe("AvailableStats", () => {
  it("has a switch for each section, on unless it's hidden", async () => {
    render(<AvailableStats choices={sectionChoices(["pages"], [])} />);
    expect(screen.getAllByRole("switch")).toHaveLength(14);
    expect(isOn("Total pages")).toBe(false);
    expect(isOn("Calendar")).toBe(true);
    expect(screen.queryByText("Upgrade plan")).toBeNull();
    await expectAccessible();
  });

  it("saves each switch at once", async () => {
    render(<AvailableStats choices={sectionChoices(["pages"], [])} />);
    await userEvent.click(toggle("Calendar"));
    await userEvent.click(toggle("Total pages"));
    expect(vi.mocked(setSectionShown).mock.calls).toEqual([["calendar", false], ["pages", true]]);
    expect(isOn("Calendar")).toBe(false);
    expect(isOn("Total pages")).toBe(true);
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("has each kind of challenge under their section, while it's on", async () => {
    render(<AvailableStats choices={sectionChoices(["challenge:BINGO"], [])} />);
    const kinds = screen.getByRole("list", { name: "Challenges shown" });
    expect(within(kinds).getAllByRole("switch").map((one) => one.getAttribute("aria-checked"))).toEqual(["true", "true", "false", "true", "true", "true"]);
    await userEvent.click(toggle("Genre"));
    await userEvent.click(toggle("Reading challenges"));
    expect(vi.mocked(setSectionShown).mock.calls).toEqual([["challenge:GENRES", false], ["challenges", false]]);
    expect(screen.queryByRole("list", { name: "Challenges shown" })).toBeNull();
    // Turned back on, the kinds are as they were.
    await userEvent.click(toggle("Reading challenges"));
    expect([isOn("Bingo"), isOn("Genre"), isOn("Alphabet")]).toEqual([false, false, true]);
  });

  it.each([
    ["is refused", () => vi.mocked(setSectionShown).mockResolvedValue({ error: "No." }), "No."],
    ["fails", () => vi.mocked(setSectionShown).mockRejectedValue(new Error("offline")), "That couldn't be saved. Please try again."],
  ])("turns back and says so when saving %s", async (_label, fail, description) => {
    fail();
    render(<AvailableStats choices={sectionChoices([], [])} />);
    await userEvent.click(toggle("Calendar"));
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ description, type: "error" }));
    expect(isOn("Calendar")).toBe(true);
  });

  it("disables a section the plan leaves out, off whatever was chosen", async () => {
    render(<AvailableStats choices={sectionChoices([], ["genres"])} />);
    const locked = toggle("Most read genre");
    expect(locked.getAttribute("aria-disabled")).toBe("true");
    expect(isOn("Most read genre")).toBe(false);
    expect(document.getElementById(locked.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Upgrade plan");
    await userEvent.click(locked);
    expect(setSectionShown).not.toHaveBeenCalled();
    await expectAccessible();
  });
});
