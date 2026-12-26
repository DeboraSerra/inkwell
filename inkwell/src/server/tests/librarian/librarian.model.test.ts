import { describe, expect, it, vi } from "vitest";

const userBook = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { userBook } }));

const model = await import("@/server/librarian/librarian.model");
const where = { userId: "user-1", status: "TO_READ" };

describe("librarian.model", () => {
  it("lists and counts only this reader's TBR", async () => {
    await model.listTbrIds("user-1");
    expect(userBook.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    await model.countTbr("user-1");
    expect(userBook.count).toHaveBeenCalledWith({ where });
  });
});
