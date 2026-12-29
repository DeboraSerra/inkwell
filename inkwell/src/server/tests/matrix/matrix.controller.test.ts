import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { ValidationError } from "@/server/errors";
import { chooseBook } from "@/server/matrix/matrix.controller";
import * as service from "@/server/matrix/matrix.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/matrix/matrix.service");

const [ONE, TWO] = ["3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b", "4f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b"];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it("chooses for the signed-in reader, and says why when it can't", async () => {
  expect(await chooseBook(2026, ONE, TWO)).toEqual({});
  expect(service.chooseBook).toHaveBeenCalledWith("user-1", 2026, ONE, TWO);
  expect(revalidatePath).toHaveBeenCalledTimes(1);
  vi.mocked(service.chooseBook).mockRejectedValueOnce(new ValidationError("No.")).mockRejectedValueOnce(new Error("bug"));
  expect(await chooseBook(2026, ONE, TWO)).toEqual({ error: "No." });
  await expect(chooseBook(2026, ONE, TWO)).rejects.toThrow("bug");
  expect(revalidatePath).toHaveBeenCalledTimes(1);
});

it("refuses what isn't a choice, and asks who is signed in first", async () => {
  for (const [year, liked, other] of [["2026", ONE, TWO], [0, ONE, TWO], [2026, "r1", TWO], [2026, ONE, null]]) {
    expect((await chooseBook(year, liked, other)).error).toContain("couldn't be read");
  }
  vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
  await expect(chooseBook(2026, ONE, TWO)).rejects.toThrow("redirect");
  expect(service.chooseBook).not.toHaveBeenCalled();
});
