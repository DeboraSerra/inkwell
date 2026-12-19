import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WishlistShare } from "@/components/pages/books/shelves/WishlistShare";
import { expectAccessible } from "../../../a11y";

describe("WishlistShare", () => {
  it("offers to share a private wishlist, in settings", async () => {
    render(<WishlistShare isPublic={false} />);
    const link = screen.getByRole("link", { name: "Share your wishlist" });
    expect(link.getAttribute("href")).toBe("/settings");
    await expectAccessible();
  });

  it("offers to make a public wishlist private", () => {
    render(<WishlistShare isPublic />);
    expect(screen.getByRole("link", { name: "Make wishlist private" })).toBeTruthy();
  });
});
