import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import * as wishlistService from "@/server/wishlist/wishlist.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/wishlist/wishlist.service");

const { setWishlistPublic } = await import("@/server/wishlist/wishlist.controller");
const service = vi.mocked(wishlistService);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("setWishlistPublic", () => {
  it("turns the signed-in reader's link on and returns it", async () => {
    service.setWishlistPublic.mockResolvedValue("tok");
    await expect(setWishlistPublic(true)).resolves.toEqual({ token: "tok" });
    expect(service.setWishlistPublic).toHaveBeenCalledWith("user-1", true);
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
    expect(revalidatePath).toHaveBeenCalledWith("/books/shelves");
  });

  it("turns it off", async () => {
    service.setWishlistPublic.mockResolvedValue(null);
    await expect(setWishlistPublic(false)).resolves.toEqual({ token: null });
  });

  it.each([[undefined], ["true"], [1]])("refuses %j", async (value) => {
    await expect(setWishlistPublic(value)).resolves.toEqual({ error: "That request isn't valid." });
    expect(service.setWishlistPublic).not.toHaveBeenCalled();
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(setWishlistPublic(true)).rejects.toThrow("NEXT_REDIRECT");
    expect(service.setWishlistPublic).not.toHaveBeenCalled();
  });

  it("rethrows anything that isn't a domain error", async () => {
    service.setWishlistPublic.mockRejectedValue(new Error("bug"));
    await expect(setWishlistPublic(true)).rejects.toThrow("bug");
  });
});
