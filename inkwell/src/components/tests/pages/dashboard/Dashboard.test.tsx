import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "@/components/pages/dashboard";
import { requireUser } from "@/server/auth/auth.guard";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
const guideCookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
const loading = vi.hoisted(() => ({ value: false }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (guideCookie.value === undefined ? undefined : { value: guideCookie.value }) }),
}));
vi.mock("@/components/pages/dashboard/ExtensionGuide", () => ({ ExtensionGuide: () => <p>Extension guide</p> }));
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
  YearGoal: ({ className }: { className?: string }) => {
    if (loading.value) throw new Promise(() => undefined);
    return <p className={className}>Year goal</p>;
  },
  YearGoalSkeleton: ({ className }: { className?: string }) => <p className={className}>Loading goal</p>,
}));

// A Server Component: awaited, then rendered.
const show = async () => render(await Dashboard());

beforeEach(() => {
  vi.clearAllMocks();
  guideCookie.value = undefined;
  loading.value = false;
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: "Ada" } as never);
});

describe("Dashboard", () => {
  it("welcomes the reader and shows each section", async () => {
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome, Ada");
    expect(screen.getByText("Extension guide")).toBeTruthy();
    expect(screen.getByText("Currently reading")).toBeTruthy();
    expect(screen.getByText("Year goal")).toBeTruthy();
  });

  it("keeps each section's place in the grid while it loads", async () => {
    const { unmount } = await show();
    const places = ["Currently reading", "Year goal", "Reading calendar", "Books by month", "Books by format", "Books by genre", "Books by author"].map((text) => screen.getByText(text).className);
    for (const place of places) expect(place).toContain("col-span-");
    unmount();
    loading.value = true;
    await show();
    expect(["Loading books", "Loading goal", "Loading month", "Loading months", "Loading formats", "Loading genres", "Loading authors"].map((text) => screen.getByText(text).className)).toEqual(places);
  });

  it("leaves the name off when there's none", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", name: null } as never);
    await show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Welcome");
  });

  it("leaves the extension guide out once it's hidden", async () => {
    guideCookie.value = "hidden";
    await show();
    expect(screen.queryByText("Extension guide")).toBeNull();
  });
});
