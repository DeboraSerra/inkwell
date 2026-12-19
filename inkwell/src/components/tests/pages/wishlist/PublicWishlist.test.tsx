import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PublicWishlist } from "@/components/pages/wishlist/PublicWishlist";
import { expectAccessible } from "../../a11y";

const books = [
  { id: "ub-1", title: "Dune", authors: ["Frank Herbert"], coverUrl: null },
  { id: "ub-2", title: "Untitled notes", authors: [], coverUrl: null },
];

describe("PublicWishlist", () => {
  it("names whose wishlist it is, and shows each book's title and authors", async () => {
    render(<PublicWishlist owner='Ada' books={books} />);
    expect(screen.getByRole("heading", { level: 1, name: "Ada’s wishlist" })).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["DuneFrank Herbert", "Untitled notes"]);
    await expectAccessible();
  });

  it("links each title to a Google Shopping search for the book, in a new tab", () => {
    render(<PublicWishlist owner='Ada' books={books} />);
    const link = within(screen.getAllByRole("listitem")[0] as HTMLElement).getByRole("link", {
      name: "Search Google for Dune (opens in a new tab)",
    });
    const url = new URL(link.getAttribute("href") ?? "");
    expect(url.origin + url.pathname).toBe("https://www.google.com/search");
    expect(url.searchParams.get("q")).toBe("Dune Frank Herbert");
    expect(url.searchParams.get("udm")).toBe("28");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("says when it's empty", () => {
    render(<PublicWishlist owner='Ada' books={[]} />);
    expect(screen.getByText("This wishlist is empty.")).toBeTruthy();
  });

  it("asks to come back past the rate limit, naming no one", () => {
    render(<PublicWishlist owner={null} books={null} />);
    expect(screen.getByRole("heading", { level: 1, name: "Wishlist" })).toBeTruthy();
    expect(screen.getByText(/Too many visits/)).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
