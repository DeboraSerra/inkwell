import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "@/components/pages/dashboard";
import { requireUser } from "@/server/auth/auth.guard";
import { loadDashboardYear } from "@/server/dashboard/dashboard.controller";
import { getYearSections } from "@/server/dashboard/dashboard.service";
import { SECTIONS } from "@/server/dashboard/sections.rules";
import { currentYear } from "@/server/goals/goal.rules";
import type { DashboardSection } from "@/types/dashboard.type";
import { getDashboardYears } from "@/server/stats/stats.service";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
const guideCookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
const loading = vi.hoisted(() => ({ value: false }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (guideCookie.value === undefined ? undefined : { value: guideCookie.value }) }),
}));
vi.mock("@/server/dashboard/dashboard.controller", () => ({ loadDashboardYear: vi.fn() }));
vi.mock("@/server/dashboard/dashboard.service", () => ({ getYearSections: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getDashboardYears: vi.fn() }));
vi.mock("@/components/common/ExtensionGuide", () => ({ ExtensionGuide: () => <p>Extension guide</p> }));
vi.mock("@/components/pages/dashboard/CurrentlyReading", () => ({
  CurrentlyReading: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Currently reading</p>;
  },
  ReadingNowSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading books</p>,
}));

vi.mock("@/components/pages/dashboard/BooksByFormat", () => ({
  BooksByFormat: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Books by format</p>;
  },
  BooksByFormatSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading formats</p>,
}));
vi.mock("@/components/pages/dashboard/BooksByGenre", () => ({
  BooksByGenre: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Books by genre</p>;
  },
  BooksByGenreSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading genres</p>,
}));
vi.mock("@/components/pages/dashboard/BooksByAuthor", () => ({
  BooksByAuthor: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Books by author</p>;
  },
  BooksByAuthorSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading authors</p>,
}));
vi.mock("@/components/pages/dashboard/TotalPages", () => ({
  TotalPages: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Total pages</p>;
  },
  TotalPagesSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading pages</p>,
}));
vi.mock("@/components/pages/dashboard/BooksByMonth", () => ({
  BooksByMonth: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Books by month</p>;
  },
  BooksByMonthSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading months</p>,
}));
vi.mock("@/components/pages/dashboard/ReadingCalendar", () => ({
  ReadingCalendar: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Reading calendar</p>;
  },
  ReadingCalendarSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading month</p>,
}));
vi.mock("@/components/pages/dashboard/YearGoal", () => ({
  YearGoal: ({ year, className }: { year: number; className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Year goal of {year}</p>;
  },
  YearGoalSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading goal</p>,
}));
vi.mock("@/components/pages/dashboard/Challenges", () => ({
  Challenges: ({ year, className }: { year: number; className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Challenges of {year}</p>;
  },
  ChallengesSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading challenges</p>,
}));

const YEAR = currentYear(new Date());
const having = (sections: DashboardSection[]) => ({ shown: sections, sections });

// A Server Component: awaited, then rendered.
const show = async () => render(await Dashboard());
const pick = async (year: number) => {
  await userEvent.click(screen.getByRole("combobox", { name: "Year shown" }));
  await userEvent.click(await screen.findByRole("option", { name: String(year) }));
};

beforeEach(() => {
  vi.clearAllMocks();
  guideCookie.value = undefined;
  loading.value = false;
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada" } as never);
  vi.mocked(getYearSections).mockResolvedValue(having([...SECTIONS]));
  vi.mocked(getDashboardYears).mockResolvedValue([YEAR, YEAR - 1, YEAR - 2]);
  vi.mocked(loadDashboardYear).mockImplementation(async (year) => ({ sections: <p>Sections of {String(year)}</p> }));
});

describe("Dashboard", () => {
  it("shows this year's sections, with no welcome", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Dashboard");
    expect(screen.queryByText(/Welcome/)).toBeNull();
    expect(screen.getByText("Extension guide")).toBeTruthy();
    expect(screen.getByText("Currently reading")).toBeTruthy();
    expect(screen.getByText(`Year goal of ${YEAR}`)).toBeTruthy();
    expect(screen.getByText(`Challenges of ${YEAR}`).className).toBe("col-span-12");
    // Right after the books being read and the goals.
    expect(screen.getByText(`Year goal of ${YEAR}`).nextElementSibling).toBe(screen.getByText(`Challenges of ${YEAR}`));
    expect(screen.getByRole("combobox", { name: "Year shown" }).textContent).toContain(String(YEAR));
    expect(getDashboardYears).toHaveBeenCalledWith("user-1", expect.any(Date));
    expect(loadDashboardYear).not.toHaveBeenCalled();
  });

  it("keeps each section's place in the grid while it loads", async () => {
    const placeOf = (text: string) => screen.getByText(text).closest("[class*='col-span-']")?.className;
    const { unmount } = await show();
    const places = ["Currently reading", `Year goal of ${YEAR}`, `Challenges of ${YEAR}`, "Reading calendar", "Books by month", "Books by format", "Books by genre", "Books by author", "Total pages"].map(placeOf);
    // Above the calendar, in the same place.
    expect(screen.getByText("Total pages").nextElementSibling).toBe(screen.getByText("Reading calendar"));
    for (const place of places) expect(place).toContain("col-span-");
    unmount();
    loading.value = true;
    await show();
    expect(["Loading books", "Loading goal", "Loading challenges", "Loading month", "Loading months", "Loading formats", "Loading genres", "Loading authors", "Loading pages"].map(placeOf)).toEqual(places);
  });

  it("shows only the sections the reader keeps, still with the books being read", async () => {
    vi.mocked(getYearSections).mockResolvedValue(having(["calendar"]));
    await show();
    expect(getYearSections).toHaveBeenCalledWith("user-1", YEAR);
    expect(screen.getByText("Reading calendar")).toBeTruthy();
    for (const hidden of [`Year goal of ${YEAR}`, "Total pages", "Books by month", "Books by format", "Books by genre", "Books by author"]) {
      expect(screen.queryByText(hidden)).toBeNull();
    }
    // Nothing beside it, so it takes the row.
    expect(screen.getByText("Currently reading").className).toBe("col-span-12");
  });

  it("still has the years to pick when this one has none of the sections kept", async () => {
    vi.mocked(getYearSections).mockResolvedValue({ shown: ["challenges"], sections: [] });
    await show();
    expect(screen.getByRole("combobox", { name: "Year shown" })).toBeTruthy();
    expect(screen.queryByText(`Challenges of ${YEAR}`)).toBeNull();
  });

  it("has no year to pick when every section is hidden", async () => {
    vi.mocked(getYearSections).mockResolvedValue(having([]));
    await show();
    expect(screen.getByText("Currently reading")).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Year shown" })).toBeNull();
  });

  it("leaves the extension guide out once it's hidden", async () => {
    guideCookie.value = "hidden";
    await show();
    expect(screen.queryByText("Extension guide")).toBeNull();
  });

  it("shows another year's sections, but the same reading log, and comes back", async () => {
    await show();
    await userEvent.click(screen.getByRole("combobox", { name: "Year shown" }));
    expect((await screen.findAllByRole("option")).map((option) => option.textContent)).toEqual([YEAR, YEAR - 1, YEAR - 2].map(String));
    await userEvent.click(screen.getByRole("option", { name: String(YEAR - 1) }));
    expect(await screen.findByText(`Sections of ${YEAR - 1}`)).toBeTruthy();
    expect(loadDashboardYear).toHaveBeenCalledWith(YEAR - 1);
    expect(screen.queryByText(`Year goal of ${YEAR}`)).toBeNull();
    expect(screen.getByText("Currently reading")).toBeTruthy();
    await pick(YEAR);
    expect(await screen.findByText(`Year goal of ${YEAR}`)).toBeTruthy();
    expect(loadDashboardYear).toHaveBeenCalledTimes(1);
  });

  it("ignores a year that arrives after another was picked", async () => {
    let arrive: (result: { sections: string }) => void = () => undefined;
    vi.mocked(loadDashboardYear).mockReturnValueOnce(new Promise((resolve) => { arrive = resolve; }));
    await show();
    await pick(YEAR - 1);
    expect(document.querySelector("[aria-busy=true]")).toBeTruthy();
    await pick(YEAR - 2);
    arrive({ sections: "Too late" });
    expect(await screen.findByText(`Sections of ${YEAR - 2}`)).toBeTruthy();
    expect(screen.queryByText("Too late")).toBeNull();
    expect(document.querySelector("[aria-busy=true]")).toBeNull();
  });

  it("loads the year showing again when the page refreshes", async () => {
    const { rerender } = await show();
    await pick(YEAR - 1);
    await screen.findByText(`Sections of ${YEAR - 1}`);
    rerender(await Dashboard());
    await waitFor(() => expect(loadDashboardYear).toHaveBeenCalledTimes(2));
    expect(screen.getByText(`Sections of ${YEAR - 1}`)).toBeTruthy();
  });

  it("goes back to this year when one doesn't load, until another does", async () => {
    vi.mocked(loadDashboardYear).mockRejectedValueOnce(new Error("offline"));
    await show();
    await pick(YEAR - 1);
    expect((await screen.findByRole("alert")).textContent).toContain(`${YEAR - 1} couldn't be loaded`);
    expect(screen.getByText(`Year goal of ${YEAR}`)).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Year shown" }).textContent).toContain(String(YEAR));
    await pick(YEAR - 1);
    expect(await screen.findByText(`Sections of ${YEAR - 1}`)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
