import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { NotFoundError } from "@/server/errors";
import { rememberNotebookWidth, saveCover, setJournalSectionShown } from "@/server/notebook/notebook.controller";
import * as notebookService from "@/server/notebook/notebook.service";

const setCookie = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({ cookies: async () => ({ set: setCookie }), headers: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/notebook/notebook.service");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("saveCover", () => {
  it("saves the signed-in reader's cover and refreshes it", async () => {
    await expect(saveCover(2026, "Dragons")).resolves.toEqual({});
    expect(notebookService.saveCover).toHaveBeenCalledWith("user-1", { year: 2026, message: "Dragons" });
    expect(revalidatePath).toHaveBeenCalledWith("/journal/2026");
  });

  it("refuses a bad message, and anyone signed out", async () => {
    expect((await saveCover(2026, "a".repeat(81))).error).toBeTruthy();
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(saveCover(2026, "Dragons")).rejects.toThrow("redirect");
    expect(notebookService.saveCover).not.toHaveBeenCalled();
  });

  it("says so for a year with no journal, and hides nothing unexpected", async () => {
    vi.mocked(notebookService.saveCover).mockRejectedValueOnce(new NotFoundError("There's no journal for that year.")).mockRejectedValueOnce(new Error("database"));
    await expect(saveCover(1990, "Dragons")).resolves.toEqual({ error: "There's no journal for that year." });
    await expect(saveCover(2026, "Dragons")).rejects.toThrow("database");
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("setJournalSectionShown", () => {
  it("saves the signed-in reader's choice and refreshes every page, for the sidebar", async () => {
    await expect(setJournalSectionShown("mosaic", false)).resolves.toEqual({});
    expect(notebookService.setJournalSectionShown).toHaveBeenCalledWith("user-1", "mosaic", false);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it.each([["reviews", false], ["contents", false], ["mosaic", "no"], [null, true], [["mosaic"], true]])("refuses %j, %j", async (slug, isShown) => {
    expect((await setJournalSectionShown(slug, isShown)).error).toBeTruthy();
    expect(notebookService.setJournalSectionShown).not.toHaveBeenCalled();
  });

  it("needs a signed-in reader", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(setJournalSectionShown("mosaic", false)).rejects.toThrow("redirect");
    expect(notebookService.setJournalSectionShown).not.toHaveBeenCalled();
  });
});

describe("rememberNotebookWidth", () => {
  it("keeps it in a cookie only the server reads", async () => {
    await rememberNotebookWidth(true);
    await rememberNotebookWidth(false);
    expect(setCookie.mock.calls.map(([name, value]) => [name, value])).toEqual([["notebookWidth", "wide"], ["notebookWidth", "narrow"]]);
    expect(setCookie.mock.calls[0][2]).toMatchObject({ httpOnly: true, sameSite: "lax" });
  });

  it("ignores anything else, and anyone signed out", async () => {
    await rememberNotebookWidth("wide");
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(rememberNotebookWidth(true)).rejects.toThrow("redirect");
    expect(setCookie).not.toHaveBeenCalled();
  });
});
