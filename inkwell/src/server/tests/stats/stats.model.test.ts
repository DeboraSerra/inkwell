import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadingStatus } from "@/generated/prisma/enums";

// A fake Prisma client that records every call.
type Args = { where?: { userId?: string; status?: string } };
const calls: { method: string; args: Args }[] = [];

const recorder = () =>
  new Proxy(
    {},
    {
      get: (_target, method: string) =>
        vi.fn(async (args: Args) => {
          calls.push({ method, args });
          return [];
        }),
    },
  );

vi.mock("@/server/db", () => ({ prisma: { userBook: recorder() } }));

const model = await import("@/server/stats/stats.model");

beforeEach(() => {
  calls.length = 0;
});

describe("stats.model", () => {
  it("lists only this reader's books on the Reading list", async () => {
    await model.listReadingBooks("user-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].args.where).toEqual({ userId: "user-1", status: ReadingStatus.READING });
  });
});
