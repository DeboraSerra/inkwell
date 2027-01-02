import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/server/auth/auth.guard";
import { rememberGoalTab, saveGoals, setGoal } from "@/server/goals/goal.controller";
import { currentYear } from "@/server/goals/goal.rules";
import * as goalService from "@/server/goals/goal.service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const jar = vi.hoisted(() => ({ set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/goals/goal.service");

const year = currentYear(new Date());
const goals = (books: string) => ({ year: books, month: "", day: "10" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

const expectRefreshed = () => {
  expect(revalidatePath).toHaveBeenCalledWith("/");
  expect(revalidatePath).toHaveBeenCalledWith("/settings");
};

describe("setGoal", () => {
  it("saves the signed-in reader's goal and refreshes where it shows", async () => {
    await expect(setGoal("month", year, "3")).resolves.toEqual({});
    expect(goalService.setGoal).toHaveBeenCalledWith("user-1", { kind: "month", year, target: 3 });
    expectRefreshed();
  });

  it("refuses a bad number, and anyone signed out", async () => {
    expect((await setGoal("year", year, "0")).error).toBeTruthy();
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(setGoal("year", year, "24")).rejects.toThrow("redirect");
    expect(goalService.setGoal).not.toHaveBeenCalled();
  });
});

describe("at New Year", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-31T23:30:00Z"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("closes the old year once it's over for the reader, and not before", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", timeZone: "Europe/Berlin" } as never);
    expect((await setGoal("year", 2026, "24")).error).toBeTruthy();
    await expect(setGoal("year", 2027, "24")).resolves.toEqual({});
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", timeZone: "America/Sao_Paulo" } as never);
    await expect(setGoal("year", 2026, "24")).resolves.toEqual({});
  });
});

describe("saveGoals", () => {
  it("saves the signed-in reader's goals and refreshes where they show", async () => {
    await expect(saveGoals(year, goals("24"))).resolves.toEqual({});
    expect(goalService.saveGoals).toHaveBeenCalledWith("user-1", { year, goals: { year: 24, month: null, day: 10 } });
    expectRefreshed();
  });

  it("saves none with a bad field, or for anyone signed out", async () => {
    expect((await saveGoals(year, goals("0"))).errors).toHaveProperty("year");
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect"));
    await expect(saveGoals(year, goals("24"))).rejects.toThrow("redirect");
    expect(goalService.saveGoals).not.toHaveBeenCalled();
  });
});

describe("rememberGoalTab", () => {
  it.each([["day", "day"], ["nonsense", "year"]])("remembers %s as %s for a year", async (value, kept) => {
    await rememberGoalTab(value);
    expect(jar.set).toHaveBeenCalledWith("goalTab", kept, expect.objectContaining({ httpOnly: true, maxAge: 31_536_000 }));
  });
});
