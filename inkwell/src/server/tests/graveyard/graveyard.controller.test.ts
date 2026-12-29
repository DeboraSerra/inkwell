import { revalidatePath } from "next/cache";
import { beforeEach, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import { saveEpitaph } from "@/server/graveyard/graveyard.controller";
import * as service from "@/server/graveyard/graveyard.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/graveyard/graveyard.service");

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

it("saves for the signed-in reader, and says why when it can't", async () => {
  expect(await saveEpitaph(READ, "Not today.")).toEqual({});
  expect(service.saveEpitaph).toHaveBeenCalledWith("user-1", { readId: READ, text: "Not today." });
  expect(revalidatePath).toHaveBeenCalledTimes(1);
  vi.mocked(service.saveEpitaph).mockRejectedValueOnce(new NotFoundError("Gone.")).mockRejectedValueOnce(new Error("bug"));
  expect(await saveEpitaph(READ, "Hi")).toEqual({ error: "Gone." });
  await expect(saveEpitaph(READ, "Hi")).rejects.toThrow("bug");
  expect(revalidatePath).toHaveBeenCalledTimes(1);
});

it("refuses one that's too long", async () => {
  expect((await saveEpitaph(READ, "a".repeat(61))).error).toContain("60");
  expect(service.saveEpitaph).not.toHaveBeenCalled();
});

it("asks who is signed in first", async () => {
  vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
  await expect(saveEpitaph(READ, "Hi")).rejects.toThrow("redirect");
  expect(service.saveEpitaph).not.toHaveBeenCalled();
});
