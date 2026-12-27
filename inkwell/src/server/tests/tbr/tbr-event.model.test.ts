import { expect, it, vi } from "vitest";

const tbrEvent = vi.hoisted(() => ({ findMany: vi.fn(), createMany: vi.fn() }));
vi.mock("@/server/db", () => ({ prisma: { tbrEvent } }));

const model = await import("@/server/tbr/tbr-event.model");

it("lists only this reader's rows, oldest first", async () => {
  await model.listTbrEvents("user-1");
  expect(tbrEvent.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: "user-1" }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] }),
  );
});

it("writes every row as this reader's", async () => {
  const event = { userBookId: "a", date: new Date("2026-12-27"), formatsBefore: [], formatsAfter: [], reason: "ADDED" as const };
  await model.createTbrEvents("user-1", [event]);
  expect(tbrEvent.createMany).toHaveBeenCalledWith({ data: [{ ...event, userId: "user-1" }] });
});
