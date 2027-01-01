import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError, RateLimitError } from "@/server/errors";
import * as editionsService from "@/server/library/editions.service";
import { finishAdd } from "@/server/library/library.service";
import { consumeRateLimit } from "@/server/rate-limit/rate-limit.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const scheduled = vi.hoisted(() => [] as (() => unknown)[]);
vi.mock("next/server", () => ({ after: (task: () => unknown) => scheduled.push(task) }));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/library/editions.service");
vi.mock("@/server/library/library.service");
vi.mock("@/server/rate-limit/rate-limit.service");

const controller = await import("@/server/library/editions.controller");
const service = vi.mocked(editionsService);
const isbn = { isbn: "9780441013593" };
const replace = { mode: "REPLACE", keepEdits: true } as const;

beforeEach(() => {
  scheduled.length = 0;
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("editions controller", () => {
  it("previews for the signed-in user, counted as a lookup", async () => {
    service.previewEdition.mockResolvedValue({ reads: 1 } as never);
    expect(await controller.previewEdition("ub", isbn)).toEqual({ preview: { reads: 1 } });
    expect(consumeRateLimit).toHaveBeenCalledWith("user-1", "ISBN_LOOKUP");
    expect(service.previewEdition).toHaveBeenCalledWith("user-1", "ub", isbn);
  });

  it("saves, then enriches after the response", async () => {
    const saved = { userBookId: "ub-2", book: { id: "b" } };
    service.saveEdition.mockResolvedValue(saved as never);
    expect(await controller.saveEdition("ub", isbn, replace)).toEqual({ userBookId: "ub-2" });
    expect(service.saveEdition).toHaveBeenCalledWith("user-1", "ub", isbn, replace);
    expect(finishAdd).not.toHaveBeenCalled();
    await scheduled[0]();
    expect(finishAdd).toHaveBeenCalledWith("user-1", saved);
  });

  it("changes, removes and switches editions for the signed-in user", async () => {
    expect(await controller.updateEdition("ub", "b", { formats: ["EBOOK"], language: "pt" })).toEqual({});
    expect(service.updateEdition).toHaveBeenCalledWith("user-1", "ub", "b", { formats: ["EBOOK"], language: "pt" });
    expect(await controller.removeEdition("ub", "b")).toEqual({});
    expect(service.removeEdition).toHaveBeenCalledWith("user-1", "ub", "b");
    expect(await controller.makeMainEdition("ub", "b", false)).toEqual({});
    expect(service.makeMainEdition).toHaveBeenCalledWith("user-1", "ub", "b", false);
  });

  it("refuses what isn't valid without calling the service", async () => {
    const error = "That request isn't valid.";
    expect(await controller.previewEdition("ub", { isbn: "" })).toEqual({ error });
    expect(await controller.saveEdition("ub", isbn, { mode: "NOPE" } as never)).toEqual({ error });
    expect(await controller.updateEdition("ub", "b", { formats: ["x"], language: null })).toEqual({ error });
    expect(await controller.removeEdition("", "b")).toEqual({ error });
    expect(await controller.makeMainEdition("ub", "b", "yes" as never)).toEqual({ error });
    expect(consumeRateLimit).not.toHaveBeenCalled();
    for (const call of Object.values(service)) if (vi.isMockFunction(call)) expect(call).not.toHaveBeenCalled();
  });

  it("shows the reader's errors and lets a bug through", async () => {
    vi.mocked(consumeRateLimit).mockRejectedValueOnce(new RateLimitError(60));
    expect((await controller.saveEdition("ub", isbn, replace)).error).toBeTruthy();
    service.removeEdition.mockRejectedValueOnce(new NotFoundError("Gone"));
    expect(await controller.removeEdition("ub", "b")).toEqual({ error: "Gone" });
    service.updateEdition.mockRejectedValueOnce(new Error("bug"));
    await expect(controller.updateEdition("ub", "b", { formats: [], language: null })).rejects.toThrow("bug");
  });
});
