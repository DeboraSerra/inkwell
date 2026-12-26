import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/components/pages/settings/Profile";
import { requireUser } from "@/server/auth/auth.guard";
import { getOpenGoals } from "@/server/goals/goal.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/wishlist/wishlist.service", () => ({ getWishlistShare: vi.fn() }));
vi.mock("@/components/pages/settings/Profile/WishlistShareSwitch", () => ({
  WishlistShareSwitch: ({ token }: { token: string | null }) => <p>Wishlist switch {token ?? "off"}</p>,
}));

vi.mock("@/server/goals/goal.service", () => ({ getOpenGoals: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ saveGoals: vi.fn() }));

beforeEach(() => {
  vi.mocked(getOpenGoals).mockResolvedValue([{ year: 2026, goals: { year: null, month: null, day: null } }]);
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

  it("has the goals of each year that can be planned", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    vi.mocked(getOpenGoals).mockResolvedValue([
      { year: 2026, goals: { year: 24, month: null, day: null } },
      { year: 2027, goals: { year: null, month: null, day: null } },
    ]);
    render(await Profile());
    const goals = within(screen.getByRole("region", { name: "Goals" }));
    expect(goals.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["Edit 2026 goals", "Edit 2027 goals"]);
    expect(goals.getByText("24")).toBeTruthy();
    expect(getOpenGoals).toHaveBeenCalledWith("user-1");
    await expectAccessible();
  });

  it("welcomes a user with no name by their email, without the provider", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: null, email: "ada.l@example.com" } as never);
    render(await Profile());
    expect(screen.getByRole("heading", { level: 2, name: "Welcome, ada.l" })).toBeTruthy();
  });
});
