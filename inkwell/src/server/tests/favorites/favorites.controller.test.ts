import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { ValidationError } from "@/server/errors";
import { pickMonthBook } from "@/server/favorites/favorites.controller";
import * as service from "@/server/favorites/favorites.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/favorites/favorites.service");

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it("picks for the signed-in reader, and says why when it can't", async () => {
  expect(await pickMonthBook(2026, 3, READ)).toEqual({});
  expect(service.pickMonthBook).toHaveBeenCalledWith("user-1", 2026, { year: 2026, month: 3, readId: READ });
  // The sidebar has the matrix or not.
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/", "layout");
  vi.mocked(service.pickMonthBook).mockRejectedValueOnce(new ValidationError("No.")).mockRejectedValueOnce(new Error("bug"));
  expect(await pickMonthBook(2026, 3, READ)).toEqual({ error: "No." });
  await expect(pickMonthBook(2026, 3, READ)).rejects.toThrow("bug");
  expect(revalidatePath).toHaveBeenCalledTimes(1);
});

it("refuses what isn't a month's pick", async () => {
  for (const [year, month, readId] of [["2026", 3, READ], [2026, 0, READ], [2026, 13, READ], [2026, 1.5, READ], [2026, 3, "r1"], [2026, 3, null]]) {
    expect((await pickMonthBook(year, month, readId)).error).toContain("couldn't be read");
  }
  expect(service.pickMonthBook).not.toHaveBeenCalled();
});

it("asks who is signed in first", async () => {
  vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
  await expect(pickMonthBook(2026, 3, READ)).rejects.toThrow("redirect");
  expect(service.pickMonthBook).not.toHaveBeenCalled();
});
