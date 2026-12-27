import { WishlistShare } from "@/components/pages/books/shelves/WishlistShare";
import { toast } from "@/components/ui/toast";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const TOKEN = "a".repeat(32);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WishlistShare", () => {
  it("opens settings while the wishlist is private", async () => {
    render(<WishlistShare wishlistToken={null} />);
    const link = screen.getByRole("button", { name: "Share wishlist" });
    expect(link.getAttribute("href")).toBe("/settings");
    await expectAccessible();
  });

  it("copies the link of a public wishlist", async () => {
    const user = userEvent.setup();
    render(<WishlistShare wishlistToken={TOKEN} />);
    expect(screen.queryByRole("link")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Share wishlist" }));
    await expect(globalThis.navigator.clipboard.readText()).resolves.toBe(
      `${globalThis.location.origin}/wishlist/${TOKEN}`,
    );
    expect(toast.add).toHaveBeenCalledWith({ description: "Link copied." });
    await expectAccessible();
  });

  it("offers the way to settings when the link can't be copied", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis.navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<WishlistShare wishlistToken={TOKEN} />);
    await user.click(screen.getByRole("button", { name: "Share wishlist" }));
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ type: "error" })));
    const [{ actionProps }] = vi.mocked(toast.add).mock.calls[0];
    expect(actionProps?.children).toBe("Open settings");
    actionProps?.onClick?.({} as Parameters<NonNullable<typeof actionProps.onClick>>[0]);
    expect(push).toHaveBeenCalledWith("/settings");
  });

  // The page is rendered on the server first, where there is no location.
  it("renders a public wishlist's button without a location", () => {
    vi.stubGlobal("location", undefined);
    vi.stubGlobal("origin", undefined);
    const html = renderToString(<WishlistShare wishlistToken={TOKEN} />);
    expect(html).toContain("Share wishlist");
    expect(html).not.toContain("undefined");
  });
});
