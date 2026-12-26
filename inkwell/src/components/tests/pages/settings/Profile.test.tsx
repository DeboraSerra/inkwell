import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/components/pages/settings/Profile";
import { requireUser } from "@/server/auth/auth.guard";
import { getYearlyGoal } from "@/server/goals/goal.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/wishlist/wishlist.service", () => ({ getWishlistShare: vi.fn() }));
vi.mock("@/components/pages/settings/Profile/WishlistShareSwitch", () => ({
  WishlistShareSwitch: ({ token }: { token: string | null }) => <p>Wishlist switch {token ?? "off"}</p>,
}));

vi.mock("@/server/goals/goal.service", () => ({ getYearlyGoal: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ setYearlyGoal: vi.fn() }));

beforeEach(() => {
  vi.mocked(getYearlyGoal).mockResolvedValue({ year: 2026, target: null });
  vi.mocked(getWishlistShare).mockResolvedValue(null);
});

// A Server Component: awaited, then rendered.
describe("Profile", () => {
  it("welcomes the user by name, and has the wishlist switch", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    vi.mocked(getWishlistShare).mockResolvedValue("tok");
    render(await Profile());
    expect(screen.getByRole("heading", { level: 2, name: "Welcome, Ada" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Wishlist" })).toBeTruthy();
    expect(screen.getByText("Wishlist switch tok")).toBeTruthy();
    expect(getWishlistShare).toHaveBeenCalledWith("user-1");
    await expectAccessible();
  });

  it("has this year's goal to set or change", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    vi.mocked(getYearlyGoal).mockResolvedValue({ year: 2026, target: 24 });
    render(await Profile());
    const goal = within(screen.getByRole("region", { name: "Reading goal" }));
    expect(goal.getByRole<HTMLInputElement>("textbox", { name: "Books to read in 2026" }).value).toBe("24");
    expect(goal.getByRole("button", { name: "Save" })).toBeTruthy();
    expect(getYearlyGoal).toHaveBeenCalledWith("user-1");
  });

  it("welcomes a user with no name by their email, without the provider", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: null, email: "ada.l@example.com" } as never);
    render(await Profile());
    expect(screen.getByRole("heading", { level: 2, name: "Welcome, ada.l" })).toBeTruthy();
  });
});
