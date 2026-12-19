import { WishlistShareSwitch } from "@/components/pages/settings/Profile/WishlistShareSwitch";
import { toast } from "@/components/ui/toast";
import { setWishlistPublic } from "@/server/wishlist/wishlist.controller";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/wishlist/wishlist.controller", () => ({
  setWishlistPublic: vi.fn(),
}));

const TOKEN = "a".repeat(32);
const link = () => `${globalThis.location.origin}/wishlist/${TOKEN}`;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("WishlistShareSwitch", () => {
  it("is off with no link while the wishlist is private", async () => {
    render(<WishlistShareSwitch token={null} />);
    const toggle = screen.getByRole("switch", {
      name: "Make your wishlist public?",
    });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.queryByRole("button", { name: "Copy link" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "About a public wishlist" }),
    ).toBeTruthy();
    await expectAccessible();
  });

  it("turns sharing on and shows the link to copy", async () => {
    vi.mocked(setWishlistPublic).mockResolvedValue({ token: TOKEN });
    render(<WishlistShareSwitch token={null} />);
    await userEvent.click(
      screen.getByRole("switch", { name: "Make your wishlist public?" }),
    );
    expect(setWishlistPublic).toHaveBeenCalledWith(true);
    expect(await screen.findByText(link())).toBeTruthy();
    expect(toast.add).toHaveBeenCalledWith({
      description: "Your wishlist is public.",
    });
  });

  it("copies the link", async () => {
    const user = userEvent.setup();
    render(<WishlistShareSwitch token={TOKEN} />);
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await expect(globalThis.navigator.clipboard.readText()).resolves.toBe(
      link(),
    );
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("selects the link instead where the clipboard isn't available", async () => {
    render(<WishlistShareSwitch token={TOKEN} />);
    const clipboard = Object.getOwnPropertyDescriptor(
      globalThis.navigator,
      "clipboard",
    );
    Object.defineProperty(globalThis.navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    try {
      await userEvent.click(screen.getByRole("button", { name: "Copy link" }));
      expect(await screen.findByText(/The link is selected/)).toBeTruthy();
    } finally {
      if (clipboard)
        Object.defineProperty(globalThis.navigator, "clipboard", clipboard);
    }
  });

  it("turns sharing off and hides the link", async () => {
    vi.mocked(setWishlistPublic).mockResolvedValue({ token: null });
    render(<WishlistShareSwitch token={TOKEN} />);
    await userEvent.click(
      screen.getByRole("switch", { name: "Make your wishlist public?" }),
    );
    expect(setWishlistPublic).toHaveBeenCalledWith(false);
    await waitFor(() => expect(screen.queryByText(link())).toBeNull());
  });

  it("keeps things as they were on an error", async () => {
    vi.mocked(setWishlistPublic).mockResolvedValue({
      error: "That request isn't valid.",
    });
    render(<WishlistShareSwitch token={TOKEN} />);
    await userEvent.click(
      screen.getByRole("switch", { name: "Make your wishlist public?" }),
    );
    await waitFor(() =>
      expect(toast.add).toHaveBeenCalledWith({
        description: "That request isn't valid.",
        type: "error",
      }),
    );
    expect(screen.getByText(link())).toBeTruthy();
  });
});
