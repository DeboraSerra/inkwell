import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { UnauthorizedError, ValidationError } from "@/server/errors";

const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ redirect }));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
const service = vi.hoisted(() => ({ getShownSections: vi.fn(), setSectionShown: vi.fn() }));
vi.mock("@/server/dashboard/dashboard.service", () => service);
vi.mock("@/server/auth/auth.guard");

vi.mock("@/components/pages/dashboard/YearSections", () => ({ YearSections: () => null }));
vi.mock("@/server/stats/stats.service", () => ({ getDashboardYears: vi.fn(async () => [2026, 2025]) }));

const { hideExtensionGuide, loadDashboardYear, setSectionShown, showExtensionGuide } = await import("@/server/dashboard/dashboard.controller");

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("hideExtensionGuide", () => {
  it("remembers the guide as hidden for a year", async () => {
    await hideExtensionGuide();
    expect(jar.set).toHaveBeenCalledWith("extensionGuide", "hidden", expect.objectContaining({ path: "/", httpOnly: true, maxAge: 31_536_000 }));
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new UnauthorizedError());
    await expect(hideExtensionGuide()).rejects.toThrow(UnauthorizedError);
    expect(jar.set).not.toHaveBeenCalled();
  });
});

describe("showExtensionGuide", () => {
  it("forgets the choice and opens the dashboard", async () => {
    await showExtensionGuide();
    expect(jar.delete).toHaveBeenCalledWith("extensionGuide");
    expect(redirect).toHaveBeenCalledWith("/");
  });
});

describe("loadDashboardYear", () => {
  it("gives the sections of a year on offer, only those the reader shows", async () => {
    service.getShownSections.mockResolvedValue(["goals"]);
    const { sections } = await loadDashboardYear(2025);
    expect(sections).toMatchObject({ props: { year: 2025, sections: ["goals"] } });
    expect(service.getShownSections).toHaveBeenCalledWith("user-1");
  });

  it.each([2024, 2027, "2025", null, {}])("refuses %j", async (year) => {
    await expect(loadDashboardYear(year)).resolves.toEqual({ error: "That year isn't available." });
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new UnauthorizedError());
    await expect(loadDashboardYear(2025)).rejects.toThrow(UnauthorizedError);
  });
});

describe("setSectionShown", () => {
  it("saves the reader's own choice and refreshes the dashboard", async () => {
    await expect(setSectionShown("goals", false)).resolves.toEqual({});
    expect(service.setSectionShown).toHaveBeenCalledWith("user-1", "goals", false);
    expect(revalidatePath.mock.calls).toEqual([["/"], ["/settings"]]);
  });

  it.each([["reading", true], ["goals", "yes"], [null, false], [["goals"], true]])("refuses %j, %j", async (section, isShown) => {
    await expect(setSectionShown(section, isShown)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.setSectionShown).not.toHaveBeenCalled();
  });

  it("explains a refusal, and lets anything else through", async () => {
    service.setSectionShown.mockRejectedValueOnce(new ValidationError("That isn't included in your plan."));
    await expect(setSectionShown("goals", true)).resolves.toEqual({ error: "That isn't included in your plan." });
    service.setSectionShown.mockRejectedValueOnce(new Error("db down"));
    await expect(setSectionShown("goals", true)).rejects.toThrow("db down");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new UnauthorizedError());
    await expect(setSectionShown("goals", true)).rejects.toThrow(UnauthorizedError);
    expect(service.setSectionShown).not.toHaveBeenCalled();
  });
});
