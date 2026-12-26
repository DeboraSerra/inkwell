import { describe, expect, it, vi } from "vitest";
import * as model from "@/server/wishlist/wishlist.model";

const fakeDb = () => {
  const user = {
    findUnique: vi.fn(async (_args: unknown) => null as unknown),
    update: vi.fn(async (_args: unknown) => ({ id: "user-1" })),
  };
  const userBook = { findMany: vi.fn(async (_args: unknown) => [] as unknown[]) };
  return { user, userBook, db: { user, userBook } as never };
};

describe("wishlist.model", () => {
  it("reads and writes only this reader's token", async () => {
    const { user, db } = fakeDb();
    user.findUnique.mockResolvedValueOnce({ wishlistToken: "t" });
    await expect(model.findShareToken("user-1", db)).resolves.toBe("t");
    expect(user.findUnique).toHaveBeenCalledWith({ where: { id: "user-1" }, select: { wishlistToken: true } });
    await expect(model.findShareToken("user-1", db)).resolves.toBeNull();

    await model.setShareToken("user-1", null, db);
    expect(user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { wishlistToken: null }, select: { id: true } });
  });

  it("finds a link's owner with only what the page needs", async () => {
    const { user, db } = fakeDb();
    await model.findUserByShareToken("t", db);
    expect(user.findUnique).toHaveBeenCalledWith({
      where: { wishlistToken: "t" },
      select: { id: true, name: true, email: true },
    });
  });

  it("lists this reader's shared wishlist books only, hearted first, then newest", async () => {
    const { userBook, db } = fakeDb();
    await model.listWishlist("user-1", 500, db);
    expect(userBook.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", status: "WISHLIST", book: { ownerId: null } },
        orderBy: [{ hearted: "desc" }, { addedAt: "desc" }, { id: "asc" }],
        take: 500,
      }),
    );
    const [[query]] = userBook.findMany.mock.calls as unknown as [[{ select: Record<string, unknown> }]];
    const { select } = query;
    expect(Object.keys(select).sort()).toEqual(["authors", "book", "coverUrl", "hearted", "id"]);
  });
});
