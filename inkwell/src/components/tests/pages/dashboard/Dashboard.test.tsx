import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "@/components/pages/dashboard";
import { requireUser } from "@/server/auth/auth.guard";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
const guideCookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (guideCookie.value === undefined ? undefined : { value: guideCookie.value }) }),
}));
vi.mock("@/components/pages/dashboard/ExtensionGuide", () => ({ ExtensionGuide: () => <p>Extension guide</p> }));
vi.mock("@/components/pages/dashboard/CurrentlyReading", () => ({
  CurrentlyReading: () => <p>Currently reading</p>,
  ReadingNowSkeleton: () => <p>Loading</p>,
}));

vi.mock("@/components/pages/dashboard/YearGoal", () => ({
  YearGoal: () => <p>Year goal</p>,
  YearGoalSkeleton: () => <p>Loading</p>,
}));

// A Server Component: awaited, then rendered.
const show = async () => render(await Dashboard());

beforeEach(() => {
  vi.clearAllMocks();
  guideCookie.value = undefined;
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada" } as never);
});

describe("Dashboard", () => {
  it("welcomes the reader and shows each section", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, Ada");
    expect(screen.getByText("Extension guide")).toBeTruthy();
    expect(screen.getByText("Currently reading")).toBeTruthy();
    expect(screen.getByText("Year goal")).toBeTruthy();
  });

  it("leaves the name off when there's none", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: null } as never);
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome");
  });

  it("leaves the extension guide out once it's hidden", async () => {
    guideCookie.value = "hidden";
    await show();
    expect(screen.queryByText("Extension guide")).toBeNull();
  });
});
