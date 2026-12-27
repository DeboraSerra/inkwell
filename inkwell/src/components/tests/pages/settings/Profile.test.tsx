import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/components/pages/settings/Profile";
import { requireUser } from "@/server/auth/auth.guard";
import { hasPassword } from "@/server/auth/auth.service";
import { getOpenGoals } from "@/server/goals/goal.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/auth/auth.service", () => ({ hasPassword: vi.fn() }));
vi.mock("@/components/pages/settings/Profile/ResetPasswordForm", () => ({
  ResetPasswordForm: ({ email }: { email: string }) => <p>Reset form for {email}</p>,
}));
vi.mock("@/server/wishlist/wishlist.service", () => ({ getWishlistShare: vi.fn() }));
vi.mock("@/components/pages/settings/Profile/WishlistShareSwitch", () => ({
  WishlistShareSwitch: ({ token }: { token: string | null }) => <p>Wishlist switch {token ?? "off"}</p>,
}));

vi.mock("@/server/goals/goal.service", () => ({ getOpenGoals: vi.fn() }));
vi.mock("@/server/auth/auth.controller", () => ({ updateProfile: vi.fn() }));
vi.mock("@/server/goals/goal.controller", () => ({ saveGoals: vi.fn() }));

beforeEach(() => {
  vi.mocked(getOpenGoals).mockResolvedValue([{ year: 2026, goals: { year: null, month: null, day: null } }]);
  vi.mocked(getWishlistShare).mockResolvedValue(null);
  vi.mocked(hasPassword).mockResolvedValue(true);
});

// A Server Component: awaited, then rendered.
describe("Profile", () => {
  it("has the reader's details and the wishlist switch", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    vi.mocked(getWishlistShare).mockResolvedValue("tok");
    render(await Profile());
    const details = within(screen.getByRole("region", { name: "Profile" }));
    expect(details.getByText("Ada")).toBeTruthy();
    expect(details.getByText("ada@example.com")).toBeTruthy();
    // The photo's place, with the name's initial.
    expect(details.getByText("A")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Wishlist" })).toBeTruthy();
    expect(screen.getByText("Wishlist switch tok")).toBeTruthy();
    expect(getWishlistShare).toHaveBeenCalledWith("user-1");
    await expectAccessible();
  });

  it("offers a password reset only to an account with a password", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" } as never);
    const { unmount } = render(await Profile());
    expect(within(screen.getByRole("region", { name: "Reset password" })).getByText("Reset form for ada@example.com")).toBeTruthy();
    expect(hasPassword).toHaveBeenCalledWith("user-1");
    unmount();
    vi.mocked(hasPassword).mockResolvedValue(false);
    render(await Profile());
    expect(screen.queryByRole("region", { name: "Reset password" })).toBeNull();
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
});
