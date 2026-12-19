import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/components/pages/settings/Profile";
import { requireUser } from "@/server/auth/auth.guard";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/wishlist/wishlist.service", () => ({ getWishlistShare: vi.fn() }));
vi.mock("@/components/pages/settings/Profile/WishlistShareSwitch", () => ({
  WishlistShareSwitch: ({ token }: { token: string | null }) => <p>Wishlist switch {token ?? "off"}</p>,
}));

beforeEach(() => {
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

  it("welcomes a user with no name by their email, without the provider", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: null, email: "ada.l@example.com" } as never);
    render(await Profile());
    expect(screen.getByRole("heading", { level: 2, name: "Welcome, ada.l" })).toBeTruthy();
  });
});
