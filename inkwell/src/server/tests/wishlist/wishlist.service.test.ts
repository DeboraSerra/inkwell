import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError, RateLimitError } from "@/server/errors";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";
import * as wishlistModel from "@/server/wishlist/wishlist.model";
import { isShareToken } from "@/server/wishlist/wishlist.rules";

vi.mock("@/server/wishlist/wishlist.model");
vi.mock("@/server/rate-limit/rate-limit.service");

const { getPublicWishlist, getWishlistShare, setWishlistPublic } = await import("@/server/wishlist/wishlist.service");
const model = vi.mocked(wishlistModel);
const TOKEN = "a".repeat(32);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("setWishlistPublic", () => {
  it("makes a new random token when there's none", async () => {
    model.findShareToken.mockResolvedValue(null);
    const token = await setWishlistPublic("user-1", true);
    expect(token && isShareToken(token)).toBe(true);
    expect(model.setShareToken).toHaveBeenCalledWith("user-1", token);
  });

  it("keeps the link there is", async () => {
    model.findShareToken.mockResolvedValue(TOKEN);
    await expect(setWishlistPublic("user-1", true)).resolves.toBe(TOKEN);
    expect(model.setShareToken).not.toHaveBeenCalled();
  });

  it("forgets the token when turned off, so the old link stops working", async () => {
    await expect(setWishlistPublic("user-1", false)).resolves.toBeNull();
    expect(model.setShareToken).toHaveBeenCalledWith("user-1", null);
  });

  it("makes a different token each time", async () => {
    model.findShareToken.mockResolvedValue(null);
    expect(await setWishlistPublic("user-1", true)).not.toBe(await setWishlistPublic("user-1", true));
  });
});

describe("getWishlistShare", () => {
  it("is the reader's own token", async () => {
    model.findShareToken.mockResolvedValue(TOKEN);
    await expect(getWishlistShare("user-1")).resolves.toBe(TOKEN);
    expect(model.findShareToken).toHaveBeenCalledWith("user-1");
  });
});

describe("getPublicWishlist", () => {
  it("shows the owner's wishlist, their own authors and cover first, counted against them", async () => {
    model.findUserByShareToken.mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" });
    model.listWishlist.mockResolvedValue([
      { id: "ub-1", hearted: true, authors: [], coverUrl: null, book: { title: "Dune", authors: ["Frank Herbert"], coverUrl: "c1" } },
      { id: "ub-2", hearted: false, authors: ["Mine"], coverUrl: "mine", book: { title: "Emma", authors: ["Jane Austen"], coverUrl: null } },
    ]);
    await expect(getPublicWishlist(TOKEN)).resolves.toEqual({
      owner: "Ada",
      books: [
        { id: "ub-1", title: "Dune", authors: ["Frank Herbert"], coverUrl: "c1", hearted: true },
        { id: "ub-2", title: "Emma", authors: ["Mine"], coverUrl: "mine", hearted: false },
      ],
    });
    expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "WISHLIST_VIEW");
    expect(model.listWishlist).toHaveBeenCalledWith("user-1", expect.any(Number));
  });

  it("names an owner with no name by their email, without the provider", async () => {
    model.findUserByShareToken.mockResolvedValue({ id: "user-1", name: null, email: "ada.l@example.com" });
    model.listWishlist.mockResolvedValue([]);
    await expect(getPublicWishlist(TOKEN)).resolves.toEqual({ owner: "ada.l", books: [] });
  });

  it("is not found for a malformed token, without asking the database", async () => {
    await expect(getPublicWishlist("nope")).rejects.toBeInstanceOf(NotFoundError);
    expect(model.findUserByShareToken).not.toHaveBeenCalled();
  });

  it("is not found for a wrong or revoked token", async () => {
    model.findUserByShareToken.mockResolvedValue(null);
    await expect(getPublicWishlist(TOKEN)).rejects.toBeInstanceOf(NotFoundError);
    expect(consumeRateLimit).not.toHaveBeenCalled();
  });

  it("shows nothing past the rate limit", async () => {
    model.findUserByShareToken.mockResolvedValue({ id: "user-1", name: "Ada", email: "ada@example.com" });
    vi.mocked(consumeRateLimit).mockRejectedValue(new RateLimitError(30));
    await expect(getPublicWishlist(TOKEN)).rejects.toBeInstanceOf(RateLimitError);
    expect(model.listWishlist).not.toHaveBeenCalled();
  });
});
