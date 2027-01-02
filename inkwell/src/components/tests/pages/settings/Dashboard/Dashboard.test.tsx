import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "@/components/pages/settings/Dashboard";
import { requireUser } from "@/server/auth/auth.guard";
import { getSectionChoices } from "@/server/dashboard/dashboard.service";
import { sectionChoices } from "@/server/dashboard/sections.rules";
import { getOpenGoals } from "@/server/goals/goal.service";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/dashboard/dashboard.service", () => ({ getSectionChoices: vi.fn() }));
vi.mock("@/server/dashboard/dashboard.controller", () => ({ setSectionShown: vi.fn() }));
vi.mock("@/server/goals/goal.service", () => ({ getOpenGoals: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ saveGoals: vi.fn() }));

beforeEach(() => {
  vi.mocked(getOpenGoals).mockResolvedValue([]);
  vi.mocked(getSectionChoices).mockResolvedValue(sectionChoices(["goals"], []));
});

// A Server Component: awaited, then rendered.
describe("Dashboard settings", () => {
  it("has the goals of each year that can be planned", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    vi.mocked(getOpenGoals).mockResolvedValue([
      { year: 2026, goals: { year: 24, month: null, day: null } },
      { year: 2027, goals: { year: null, month: null, day: null } },
    ]);
    render(await Dashboard());
    const goals = within(screen.getByRole("region", { name: "Goals" }));
    expect(goals.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["Edit 2026 goals", "Edit 2027 goals"]);
    expect(goals.getByText("24")).toBeTruthy();
    expect(getOpenGoals).toHaveBeenCalledWith("user-1", expect.any(Date));
    await expectAccessible();
  });

  it("has the reader's own choice of sections", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
    render(await Dashboard());
    const stats = within(screen.getByRole("region", { name: "Available stats" }));
    expect(stats.getByRole("switch", { name: "Reading goals" }).getAttribute("aria-checked")).toBe("false");
    expect(getSectionChoices).toHaveBeenCalledWith("user-1");
  });
});
