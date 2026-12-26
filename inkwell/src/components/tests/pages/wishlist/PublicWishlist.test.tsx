import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PublicWishlist } from "@/components/pages/wishlist/PublicWishlist";
import { expectAccessible } from "../../a11y";

const books = [
  { id: "ub-1", title: "Dune", authors: ["Frank Herbert"], coverUrl: null, hearted: false },
  { id: "ub-2", title: "Untitled notes", authors: [], coverUrl: null, hearted: false },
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

  const listed = () =>
    screen.getAllByRole("list").map((list) => [
      list.getAttribute("aria-labelledby") && document.getElementById(list.getAttribute("aria-labelledby") ?? "")?.textContent,
      within(list).getAllByRole("link").map((link) => link.textContent),
    ]);

  it("lists the books they really want first, then the ones they might", async () => {
    render(<PublicWishlist owner='Ada' books={[books[0], { ...books[1], hearted: true }]} />);
    expect(listed()).toEqual([
      ["Really wants", ["Untitled notes"]],
      ["Might want", ["Dune"]],
    ]);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    await expectAccessible();
  });

  it("leaves out an empty list, and has no headings with no hearted book", () => {
    const { unmount } = render(<PublicWishlist owner='Ada' books={[{ ...books[0], hearted: true }]} />);
    expect(listed()).toEqual([["Really wants", ["Dune"]]]);
    unmount();
    render(<PublicWishlist owner='Ada' books={books} />);
    expect(listed()).toEqual([[null, ["Dune", "Untitled notes"]]]);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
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
