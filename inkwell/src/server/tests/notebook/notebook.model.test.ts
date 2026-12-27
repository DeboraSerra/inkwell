import { beforeEach, describe, expect, it, vi } from "vitest";

const notebook = vi.hoisted(() => ({ findUnique: vi.fn(), upsert: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { notebook } }));

const model = await import("@/server/notebook/notebook.model");
const where = { userId_year: { userId: "user-1", year: 2026 } };

beforeEach(() => vi.clearAllMocks());

describe("notebook.model", () => {
  it("finds only this reader's notebook for the year", async () => {
    await model.findNotebook("user-1", 2026);
    expect(notebook.findUnique).toHaveBeenCalledWith({ where, select: { coverMessage: true } });
  });

  it("keeps one notebook per reader and year", async () => {
    await model.saveCoverMessage("user-1", { year: 2026, message: "Dragons" });
    expect(notebook.upsert).toHaveBeenCalledWith({
      where,
      create: { userId: "user-1", year: 2026, coverMessage: "Dragons" },
      update: { coverMessage: "Dragons" },
    });
  });
});
