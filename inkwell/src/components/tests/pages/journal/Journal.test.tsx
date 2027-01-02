import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import JournalHome from "@/app/(app)/journal/page";
import JournalPage, { generateMetadata } from "@/app/(app)/journal/[year]/[[...page]]/page";
import JournalImagesPage from "@/app/journal-images/[year]/page";
import NotebookLayout from "@/app/(app)/journal/[year]/layout";
import { JOURNAL_SECTIONS } from "@/lib/journal-pages";
import { getGraves } from "@/server/graveyard/graveyard.service";
import { getAuthors } from "@/server/authors/authors.service";
import { getPublishers } from "@/server/publishers/publishers.service";
import { findReviewYear, getReviews, listReviewPages } from "@/server/reviews/reviews.service";
import { getReadingList } from "@/server/reading-list/reading-list.service";
import { getMatrix, getYearFavorites } from "@/server/matrix/matrix.service";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import { getChallenges, getStartedCards } from "@/server/challenges/challenge.service";
import { requireUser } from "@/server/auth/auth.guard";
import { currentYear } from "@/server/goals/goal.rules";
import { getGoalsReached } from "@/server/goals/goals-reached.service";
import { getYearGoals } from "@/server/goals/goal.service";
import { getTrackerDays } from "@/server/journal/journal.service";
import { isNotebookWide } from "@/server/notebook/notebook.request";
import { describeJournals, getCoverMessage } from "@/server/notebook/notebook.service";
import { countUnfinished, getTrackedSeries } from "@/server/series/series.service";
import { getBooksAdded, getThenVsNow, getFinishedByMonth, getFinishedCount, getFinishedYears, getJournalYears, getMosaic, getYearNumbers, getYearRecords } from "@/server/stats/stats.service";
import { yearRecords } from "@/server/stats/year-records.rules";
import { getTbrYears } from "@/server/tbr/tbr.service";
import { expectAccessible } from "../../a11y";

vi.mock("next/font/google", () => ({ Caveat: () => ({ variable: "font-caveat" }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: () => {
    throw new Error("not found");
  },
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ getJournalYears: vi.fn(), getFinishedByMonth: vi.fn(), getFinishedCount: vi.fn(), getFinishedYears: vi.fn(), getMosaic: vi.fn(), getYearNumbers: vi.fn(), getBooksAdded: vi.fn(), getThenVsNow: vi.fn(), getYearRecords: vi.fn() }));
vi.mock("@/server/challenges/challenge.service", () => ({ getChallenges: vi.fn(), getStartedCards: vi.fn(), getTropeGenres: vi.fn() }));
vi.mock("@/server/challenges/challenge.controller", () => ({ dealAuthors: vi.fn(), dealGenres: vi.fn(), startCustom: vi.fn() }));
vi.mock("@/server/favorites/favorites.service", () => ({ getMonthFavorites: vi.fn() }));
vi.mock("@/server/graveyard/graveyard.controller", () => ({ saveEpitaph: vi.fn() }));
vi.mock("@/server/graveyard/graveyard.service", () => ({ getGraves: vi.fn() }));
vi.mock("@/server/authors/authors.service", () => ({ getAuthors: vi.fn() }));
vi.mock("@/server/publishers/publishers.service", () => ({ getPublishers: vi.fn() }));
vi.mock("@/server/reading-list/reading-list.service", () => ({ getReadingList: vi.fn() }));
vi.mock("@/server/reviews/reviews.service", () => ({ findReviewYear: vi.fn(), getReviews: vi.fn(), listReviewPages: vi.fn() }));
vi.mock("@/server/matrix/matrix.service", () => ({ getMatrix: vi.fn(), getYearFavorites: vi.fn() }));
vi.mock("@/server/matrix/matrix.controller", () => ({ chooseBook: vi.fn() }));
vi.mock("@/server/favorites/favorites.controller", () => ({ pickMonthBook: vi.fn() }));
vi.mock("@/server/series/series.service", () => ({ getTrackedSeries: vi.fn(), countUnfinished: vi.fn() }));
vi.mock("@/server/series/series.controller", () => ({ addSeries: vi.fn(), editSeries: vi.fn(), removeSeries: vi.fn() }));
vi.mock("@/server/notebook/notebook.request", () => ({ isNotebookWide: vi.fn() }));
vi.mock("@/server/goals/goals-reached.service", () => ({ getGoalsReached: vi.fn() }));
vi.mock("@/server/goals/goal.service", () => ({ getYearGoals: vi.fn() }));
vi.mock("@/server/journal/journal.service", () => ({ getTrackerDays: vi.fn() }));
vi.mock("@/server/tbr/tbr.service", () => ({ getTbrYears: vi.fn() }));
vi.mock("@/server/notebook/notebook.service", () => ({ describeJournals: vi.fn(), getCoverMessage: vi.fn() }));
vi.mock("@/server/notebook/notebook.controller", () => ({ saveCover: vi.fn() }));

const props = (year: string, ...page: string[]) => ({ params: Promise.resolve({ year, page: page.length ? page : undefined }) });
// Tailwind's classes as a narrow notebook and one with room for two pages have them.
const NARROW = ".hidden { display: none }";
const WIDE = String.raw`.\@4xl\:hidden { display: none }`;
const setNotebookWidth = (css: string) => {
  const style = document.createElement("style");
  style.id = "width";
  style.textContent = css;
  document.querySelector("#width")?.remove();
  document.head.append(style);
};
const papers = () => screen.getAllByRole("region").map((paper) => within(paper).getByRole("heading").textContent);
const show = async (year: string, ...page: string[]) => render(await JournalPage(props(year, ...page)));
const link = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
// Links with the look of a button, which Base UI gives a button's role.
const pageLink = (name: string) => screen.getByRole("button", { name }).getAttribute("href");

afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.setSystemTime("2026-06-15");
  setNotebookWidth(NARROW);
  vi.unstubAllEnvs();
  // Every section, built or not.
  vi.stubEnv("NODE_ENV", "development");
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getJournalYears).mockResolvedValue([2025, 2026]);
  vi.mocked(describeJournals).mockImplementation(async (_user, years) => years.map((year) => ({ year, hidden: [] })));
  vi.mocked(getTrackedSeries).mockResolvedValue([]);
  vi.mocked(isNotebookWide).mockResolvedValue(false);
  vi.mocked(getTrackerDays).mockResolvedValue([]);
  vi.mocked(getFinishedCount).mockResolvedValue(0);
  vi.mocked(getFinishedYears).mockResolvedValue([]);
  vi.mocked(getFinishedByMonth).mockResolvedValue([]);
  vi.mocked(getGoalsReached).mockResolvedValue({ goals: { year: 24, month: null, day: 5 }, finished: 9, monthBooks: Array(12).fill(0), monthDays: Array(12).fill(0), bestStreak: 3 });
  vi.mocked(getBooksAdded).mockResolvedValue([{ year: 2026, total: 1, formats: { EBOOK: 1, PHYSICAL: 0, AUDIO: 0 } }]);
  vi.mocked(getYearFavorites).mockResolvedValue([]);
  vi.mocked(getGraves).mockResolvedValue([]);
  vi.mocked(getReadingList).mockResolvedValue([]);
  vi.mocked(listReviewPages).mockResolvedValue([]);
  vi.mocked(getReviews).mockResolvedValue([]);
  vi.mocked(findReviewYear).mockResolvedValue(null);
  vi.mocked(getPublishers).mockResolvedValue([]);
  vi.mocked(getAuthors).mockResolvedValue([]);
  vi.mocked(getYearRecords).mockResolvedValue({ ...yearRecords([], [], 2026), pagesPerDay: 38 });
  vi.mocked(getThenVsNow).mockResolvedValue({
    books: { now: 2, before: 1, whole: 3 },
    pages: { now: 500, before: 300, whole: 900 },
    missing: { now: [], before: [] },
    formats: [{ of: "EBOOK", now: 2, before: 1 }],
    genres: [{ of: "Fantasy", now: 2, before: 1 }],
  });
  const none = { books: 0, pages: 0, rereads: 0, ebooks: 0, audiobooks: 0, physical: 0, missing: [] };
  vi.mocked(getYearNumbers).mockResolvedValue({ months: Array(12).fill(none), undated: null, total: none });
  vi.mocked(getMosaic).mockResolvedValue({ genres: [], squares: [] });
  vi.mocked(getChallenges).mockResolvedValue([]);
  vi.mocked(getStartedCards).mockResolvedValue([]);
  vi.mocked(getMonthFavorites).mockResolvedValue([]);
  vi.mocked(getMatrix).mockResolvedValue({ available: [], books: [], choices: [], places: [] });
  vi.mocked(getYearGoals).mockResolvedValue({ year: null, month: null, day: null });
  const tbr = (total: number) => Array(12).fill({ initial: total, added: 0, removed: 0, total, isEstimate: false });
  vi.mocked(getTbrYears).mockResolvedValue({ ALL: tbr(60), EBOOK: tbr(30), PHYSICAL: tbr(20), AUDIO: tbr(15) });
});

describe("the journal", () => {
  it.each([NARROW, WIDE])("opens a year's notebook on its cover, alone", async (width) => {
    setNotebookWidth(width);
    vi.mocked(getCoverMessage).mockResolvedValue("Dragons, mostly");
    await show("2025");
    expect(getCoverMessage).toHaveBeenCalledWith("user-1", 2025);
    const cover = within(screen.getByRole("region", { name: "Cover of the 2025 reading journal" }));
    expect(cover.getByRole("heading", { level: 1 }).textContent).toBe("Dragons, mostly");
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(pageLink("Next: Contents")).toBe("/journal/2025/contents");
    expect(screen.queryByRole("button", { name: /^Previous/ })).toBeNull();
    await expectAccessible();
  });

  it("has a link to each section in the contents", async () => {
    await show("2025", "contents");
    const paper = screen.getByRole("region", { name: "Contents" });
    expect(paper.className).toContain("notebook");
    expect(within(paper).getAllByRole("link")).toHaveLength(15);
    expect(link("Reading mosaic")).toBe("/journal/2025/mosaic");
    expect(getJournalYears).toHaveBeenCalledWith("user-1", expect.any(Date));
    await expectAccessible();
  });

  it("is the same in the HTML the server sends as in the notebook the layout keeps", async () => {
    const page = await JournalPage(props("2025", "contents"));
    const server = renderToString(<NotebookLayout>{page}</NotebookLayout>);
    expect(server).toContain("Reading mosaic");
    render(<NotebookLayout>{page}</NotebookLayout>);
    expect(papers()).toEqual(["Contents"]);
  });

  it("reads the cover's message on every page, to close at once", async () => {
    vi.mocked(getCoverMessage).mockClear();
    await show("2026", "contents");
    await show("2026", "reviews");
    expect(getCoverMessage).toHaveBeenCalledTimes(2);
  });

  it("has the year's goals first, right after the contents", async () => {
    const { unmount } = await show("2026", "goals");
    expect(getGoalsReached).toHaveBeenCalledWith("user-1", 2026);
    expect(papers()).toEqual(["Reading goals"]);
    expect(pageLink("Previous: Contents")).toBe("/journal/2026/contents");
    expect(pageLink("Next: TBR tracker")).toBe("/journal/2026/tbr");
    expect(link("See the days")).toBe("/journal/2026/reading-tracker");
    expect(link("Choose one")).toBe("/settings?tab=dashboard");
    await expectAccessible();
    unmount();
    vi.mocked(describeJournals).mockResolvedValue([{ year: 2025, hidden: ["reading-tracker"] }]);
    await show("2025", "goals");
    expect(screen.queryByRole("link", { name: /See the days|Choose one/ })).toBeNull();
  });

  it("reads the TBR only when its page is nearby", async () => {
    vi.mocked(getTbrYears).mockClear();
    await show("2025", "reviews");
    expect(getTbrYears).not.toHaveBeenCalled();
    await show("2025", "tbr");
    expect(getTbrYears).toHaveBeenCalledExactlyOnceWith("user-1", 2025);
    expect(screen.getByRole("heading", { level: 1, name: "TBR tracker" }).querySelector(".highlighter")).toBeTruthy();
  });

  it.each([
    [["tbr"], "TBR tracker", "60"],
    [["tbr", "2"], "Ebook TBR", "30"],
    [["tbr", "3"], "Physical TBR", "20"],
    [["tbr", "4"], "Audiobook TBR", "15"],
  ])("has a page of the TBR at %s", async (page, title, total) => {
    await show("2025", ...page);
    const paper = within(screen.getByRole("region", { name: title }));
    expect(within(paper.getByRole("row", { name: /^May/ })).getAllByRole("cell").at(-1)?.textContent).toBe(total);
  });

  it("has as many pages of series as they take, and the contents count them", async () => {
    vi.mocked(getTrackedSeries).mockResolvedValue(Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, name: `Series ${index}`, bookCount: 3, books: [] })));
    const { unmount } = await show("2026", "series", "2");
    expect(getTrackedSeries).toHaveBeenCalledWith("user-1", 2026);
    const paper = within(screen.getByRole("region", { name: "Series tracker, page 2" }));
    // The same title as the first page, with the number by the year.
    expect(paper.getByText("Series tracker")).toBeTruthy();
    expect(paper.getByText("2026").textContent).toBe("2026 · 2");
    expect(paper.getAllByRole("button", { name: /^Edit/ })).toHaveLength(1);
    expect(paper.getByRole("button", { name: "Edit Series 7" })).toBeTruthy();
    await expect(generateMetadata(props("2026", "series", "2"))).resolves.toMatchObject({ title: "Series tracker, page 2 · Journal 2026 · Inkwell" });
    unmount();
    await show("2026", "contents");
    expect(screen.getByRole("link", { name: "Reading tracker" }).textContent).toContain("9");
  });

  it("fits more series on a page of a notebook with two side by side", async () => {
    vi.mocked(isNotebookWide).mockResolvedValue(true);
    vi.mocked(getTrackedSeries).mockResolvedValue(Array.from({ length: 11 }, (_, index) => ({ id: `${index}`, name: `S${index}`, bookCount: 3, books: [] })));
    await show("2026", "series");
    expect(within(screen.getByRole("region", { name: "Series tracker" })).getAllByRole("button", { name: /^Edit/ })).toHaveLength(11);
  });

  it("reads the days and the daily goal for the reading tracker only when its page is nearby", async () => {
    vi.mocked(getTrackerDays).mockClear();
    vi.mocked(getYearGoals).mockClear();
    await show("2025", "reviews");
    expect(getTrackerDays).not.toHaveBeenCalled();
    expect(getYearGoals).not.toHaveBeenCalled();
    vi.mocked(getYearGoals).mockResolvedValue({ year: 30, month: 40, day: 12 });
    vi.mocked(getTrackerDays).mockResolvedValue([{ day: "2025-02-03", percent: 12, books: [{ id: "a", title: "Dune", percent: 12 }] }]);
    await show("2025", "reading-tracker");
    expect(getTrackerDays).toHaveBeenCalledExactlyOnceWith("user-1", 2025);
    expect(screen.getByRole("button", { name: "February 3. Dune, 12%. Goal reached" })).toBeTruthy();
    expect(getYearGoals).toHaveBeenCalledExactlyOnceWith("user-1", 2025);
  });

  it("reads the mosaic only when one of its pages is nearby", async () => {
    vi.mocked(getMosaic).mockClear();
    await show("2025", "reviews");
    expect(getMosaic).not.toHaveBeenCalled();
    vi.mocked(getMosaic).mockResolvedValue({ genres: ["Fantasy"], squares: [] });
    await show("2025", "mosaic");
    expect(getMosaic).toHaveBeenCalledExactlyOnceWith("user-1", 2025);
    expect(screen.getByText("Fantasy")).toBeTruthy();
  });

  it("has Booktris right before the challenges, with the mosaic's books", async () => {
    vi.mocked(getMosaic).mockResolvedValue({ genres: ["Fantasy"], squares: [{ id: "a", bands: { month: 0, days: 0, pages: 0, genre: 0 }, book: { id: "b", title: "Emma" }, days: 1, pages: 90, genre: "Fantasy" }] });
    await show("2026", "booktris");
    expect(within(screen.getByRole("list", { name: "Booktris of 2026: 1 book finished" })).getByRole("button", { name: "Emma. Fantasy" })).toBeTruthy();
    expect(pageLink("Next: Reading challenges")).toBe("/journal/2026/challenges");
  });

  it("adds a page to the mosaic once there's a book for its first square", async () => {
    const squares = Array.from({ length: 141 }, (_, index) => ({ id: `${index}`, bands: { month: 0, days: 0, pages: 0, genre: 0 }, book: { id: "b", title: "Emma" }, days: 1, pages: 90, genre: "Fantasy" }));
    vi.mocked(getMosaic).mockResolvedValue({ genres: [], squares });
    vi.mocked(getFinishedCount).mockResolvedValue(140);
    await expect(JournalPage(props("2026", "mosaic", "3"))).rejects.toThrow("not found");
    vi.mocked(getFinishedCount).mockResolvedValue(141);
    await show("2026", "mosaic", "3");
    expect(getFinishedCount).toHaveBeenLastCalledWith("user-1", 2026);
    const paper = screen.getByRole("region", { name: "Reading mosaic, page 3" });
    expect(paper.querySelectorAll("[data-filled]")).toHaveLength(1);
  });

  it("celebrates the year's goal of books on the mosaic", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.mocked(getMosaic).mockResolvedValue({ genres: [], squares: [{ id: "a", bands: { month: 0, days: 0, pages: 0, genre: 0 }, book: { id: "b", title: "Emma" }, days: 1, pages: 90, genre: "" }] });
    vi.mocked(getYearGoals).mockResolvedValue({ year: 1, month: null, day: null });
    await show("2026", "mosaic", "2");
    expect(getYearGoals).toHaveBeenLastCalledWith("user-1", 2026);
    expect(document.querySelector("canvas")).toBeTruthy();
  });

  it("offers last year's unfinished series only on an empty tracker", async () => {
    vi.mocked(countUnfinished).mockResolvedValue(2);
    const { unmount } = await show("2026", "series");
    expect(countUnfinished).toHaveBeenCalledExactlyOnceWith("user-1", 2026);
    expect(screen.getByRole("button", { name: "Bring 2 unfinished from 2025" })).toBeTruthy();
    unmount();
    await show("2026", "reviews");
    vi.mocked(getTrackedSeries).mockResolvedValue([{ id: "a", name: "Dune", bookCount: 6, books: [] }]);
    await show("2026", "series");
    expect(countUnfinished).toHaveBeenCalledTimes(1);
  });

  it("goes to the last page of series from one that's gone, and has none further", async () => {
    await expect(JournalPage(props("2026", "series", "2"))).rejects.toThrow("redirect /journal/2026/series");
    // One only a smaller screen had goes to the last too.
    await expect(JournalPage(props("2026", "series", "5"))).rejects.toThrow("redirect /journal/2026/series");
    await expect(JournalPage(props("2026", "series", "101"))).rejects.toThrow("not found");
    await expect(JournalPage(props("2026", "series", "x"))).rejects.toThrow("not found");
    await expect(JournalPage(props("2024", "series", "2"))).rejects.toThrow("not found");
  });

  it("goes from page to page, saying where to", async () => {
    await show("2026", "challenges");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reading challenges");
    expect(screen.getByRole("button", { name: "Alphabet challenge Start" })).toBeTruthy();
    expect(getChallenges).toHaveBeenCalledWith("user-1", 2026);
    expect(pageLink("Previous: Booktris")).toBe("/journal/2026/booktris");
    expect(pageLink("Next: Book of the month")).toBe("/journal/2026/favorites");
    await expectAccessible();
  });

  it("gives a started challenge its own page, with its name on top", async () => {
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "ALPHABET", genre: "" }]);
    vi.mocked(getChallenges).mockResolvedValue([{ id: "c1", kind: "ALPHABET", look: "COVERS", genre: "", squares: [], filled: 0 }]);
    const { unmount } = await show("2026", "challenges");
    expect(pageLink("Next: Alphabet challenge")).toBe("/journal/2026/challenges/2");
    unmount();
    await show("2026", "challenges", "2");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Alphabet challenge");
    expect(pageLink("Previous: Reading challenges")).toBe("/journal/2026/challenges");
    expect((await generateMetadata(props("2026", "challenges", "2"))).title).toBe("Alphabet challenge · Journal 2026 · Inkwell");
  });

  it("names each trope challenge after its genre", async () => {
    const card = (id: string, genre: string) => ({ id, kind: "TROPES" as const, look: "COVERS" as const, genre, squares: [], filled: 0 });
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "TROPES", genre: "Romance" }, { kind: "TROPES", genre: "Fantasy" }]);
    vi.mocked(getChallenges).mockResolvedValue([card("c1", "Romance"), card("c2", "Fantasy")]);
    await show("2026", "challenges", "3");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Fantasy trope challenge, page 2");
    expect(screen.getByText("· 2", { exact: false, selector: "[aria-hidden]" })).toBeTruthy();
    expect(pageLink("Previous: Romance trope challenge, page 1")).toBe("/journal/2026/challenges/2");
    expect(screen.getAllByText("Page 1")).not.toHaveLength(0);
    expect(screen.getByRole("button", { name: "Remove the Fantasy trope challenge" })).toBeTruthy();
    cleanup();
    await show("2026", "challenges");
    expect(pageLink("Next: Romance trope challenge, page 1")).toBe("/journal/2026/challenges/2");
    expect(screen.queryByText("Page 1")).toBeNull();
  });

  it("says only \"Trope challenges\" on the way back from the bingo", async () => {
    const card = (id: string, kind: "TROPES" | "BINGO", genre: string) => ({ id, kind, look: "COVERS" as const, genre, squares: [], filled: 0 });
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "TROPES", genre: "Romance" }, { kind: "TROPES", genre: "Fantasy" }, { kind: "BINGO", genre: "" }]);
    vi.mocked(getChallenges).mockResolvedValue([card("c1", "TROPES", "Romance"), card("c2", "TROPES", "Fantasy"), card("c3", "BINGO", "")]);
    await show("2026", "challenges", "4");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Bingo challenge");
    expect(pageLink("Previous: Trope challenges, page 2")).toBe("/journal/2026/challenges/3");
    expect(screen.getAllByText("Trope challenges")).not.toHaveLength(0);
  });

  it("numbers the bingos once a year has two", async () => {
    const card = (id: string, kind: "TROPES" | "BINGO", genre: string) => ({ id, kind, look: "COVERS" as const, genre, squares: [], filled: 0 });
    vi.mocked(getStartedCards).mockResolvedValue([{ kind: "TROPES", genre: "Romance" }, { kind: "BINGO", genre: "" }, { kind: "BINGO", genre: "" }]);
    vi.mocked(getChallenges).mockResolvedValue([card("c1", "TROPES", "Romance"), card("c2", "BINGO", ""), card("c3", "BINGO", "")]);
    await show("2026", "challenges", "3");
    expect(pageLink("Previous: Trope challenges, page 1")).toBe("/journal/2026/challenges/2");
    expect(pageLink("Next: Bingo challenge, page 2")).toBe("/journal/2026/challenges/4");
    expect(screen.getAllByText("Page 2")).not.toHaveLength(0);
    cleanup();
    await show("2026", "challenges", "4");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Bingo challenge, page 2");
    expect(pageLink("Previous: Bingo challenge, page 1")).toBe("/journal/2026/challenges/3");
  });

  it("goes back to picking one from the page of a removed challenge", async () => {
    await expect(JournalPage(props("2026", "challenges", "2"))).rejects.toThrow("redirect /journal/2026/challenges");
    await expect(JournalPage(props("2026", "challenges", "99"))).rejects.toThrow("not found");
    await expect(JournalPage(props("2024", "challenges", "2"))).rejects.toThrow("not found");
  });

  it("goes back to the cover, and has nothing after the last page", async () => {
    const { unmount } = await show("2026", "contents");
    expect(pageLink("Next: Reading goals")).toBe("/journal/2026/goals");
    expect(pageLink("Previous: Cover")).toBe("/journal/2026");
    unmount();
    await show("2026", "reviews");
    expect(screen.queryByRole("button", { name: /^Next/ })).toBeNull();
  });

  it("shows two pages where they fit, and moves by two", async () => {
    setNotebookWidth(WIDE);
    const { unmount } = await show("2026", "matrix");
    expect(papers()).toEqual(["Book matrix", "Reading statistics"]);
    expect(getMatrix).toHaveBeenCalledWith("user-1", []);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Book matrix");
    expect(pageLink("Previous: Reading challenges")).toBe("/journal/2026/challenges");
    expect(pageLink("Next: Books by month")).toBe("/journal/2026/statistics/2");
    unmount();
    const list = await show("2026", "statistics");
    expect(papers()).toEqual(["Book matrix", "Reading statistics"]);
    expect(within(screen.getByRole("region", { name: "Reading statistics" })).getAllByRole("link").map((line) => [line.textContent, line.getAttribute("href")])).toEqual([
      ["Books by month 18", "/journal/2026/statistics/2"],
      ["Covers by month 19", "/journal/2026/statistics/3"],
      ["The year in numbers 20", "/journal/2026/statistics/4"],
      ["Books added 21", "/journal/2026/statistics/5"],
      ["The year's records 22", "/journal/2026/statistics/6"],
      ["Then vs now 23", "/journal/2026/statistics/7"],
    ]);
    expect(screen.queryByRole("button", { name: "All statistics" })).toBeNull();
    await expectAccessible();
    list.unmount();
    const byMonth = await show("2026", "statistics", "3");
    expect(papers()).toEqual(["Books by month", "Covers by month"]);
    expect(getFinishedYears).toHaveBeenCalledWith("user-1");
    expect(getFinishedByMonth).toHaveBeenCalledWith("user-1", 2026);
    await expectAccessible();
    byMonth.unmount();
    const numbers = await show("2026", "statistics", "4");
    expect(papers()).toEqual(["The year in numbers", "Books added"]);
    expect(getYearNumbers).toHaveBeenCalledWith("user-1", 2026);
    expect(getBooksAdded).toHaveBeenCalledWith("user-1", 2026);
    expect(screen.getAllByRole("table")).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Years" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "All statistics" }).map((back) => back.getAttribute("href"))).toEqual(["/journal/2026/statistics", "/journal/2026/statistics"]);
    await expectAccessible();
    numbers.unmount();
    const compared = await show("2026", "statistics", "6");
    expect(papers()).toEqual(["The year's records", "Then vs now"]);
    expect(getYearRecords).toHaveBeenCalledWith("user-1", 2026);
    expect(screen.getByRole("list", { name: "Records" })).toBeTruthy();
    expect(getThenVsNow).toHaveBeenCalledWith("user-1", 2026, expect.any(Date));
    expect(getYearFavorites).toHaveBeenCalledWith("user-1", [2025, 2026], expect.any(Date));
    expect(screen.getByRole("list", { name: "Books and pages" })).toBeTruthy();
    await expectAccessible();
    compared.unmount();
    const last = await show("2026", "graveyard");
    expect(papers()).toEqual(["DNF graveyard", "Reading list"]);
    expect(getGraves).toHaveBeenCalledWith("user-1", 2026, expect.any(Date));
    expect(screen.getByText(/^Nothing rests here/)).toBeTruthy();
    last.unmount();
    await show("2026", "reviews");
    expect(papers()).toEqual(["Book reviews"]);
    expect(screen.queryByRole("button", { name: /^Next/ })).toBeNull();
  });

  it("has a library card for every eight finished reads", async () => {
    vi.mocked(getFinishedCount).mockResolvedValue(9);
    vi.mocked(getReadingList).mockResolvedValue(Array.from({ length: 9 }, (_, index) => ({ id: `r${index}`, bookId: `b${index}`, title: `Book ${index}`, authors: ["Ann"], formats: [], started: null, finished: "3 Jan", rating: 8 })));
    await show("2026", "reading-list", "2");
    expect(getReadingList).toHaveBeenCalledWith("user-1", 2026);
    expect(screen.getByText("Card no. 2").parentElement?.textContent).toContain("9 of 9");
    expect(within(screen.getByRole("list", { name: "Finished books" })).getAllByRole("link").map((line) => line.getAttribute("href"))).toEqual(["/journal/2026/reviews/r8"]);
    await expect(JournalPage(props("2026", "reading-list", "3"))).rejects.toThrow();
  });

  it("has the year's authors before the publishers", async () => {
    vi.mocked(getAuthors).mockResolvedValue([{ name: "Ann Lee", count: 3, finished: [] }]);
    await show("2026", "authors");
    expect(getAuthors).toHaveBeenCalledWith("user-1", 2026);
    expect(screen.getByRole("button", { name: "Ann Lee 3" })).toBeTruthy();
    expect(pageLink("Previous: Reading tracker")).toBe("/journal/2026/reading-tracker");
    expect(pageLink("Next: Publisher tracker")).toBe("/journal/2026/publishers");
  });

  it("has all the publishers on one page, with the other trackers", async () => {
    vi.mocked(getPublishers).mockResolvedValue(Array.from({ length: 40 }, (_, index) => ({ name: `Press ${index}`, count: 1, finished: [] })));
    await show("2026", "publishers");
    expect(getPublishers).toHaveBeenCalledWith("user-1", 2026);
    expect(screen.getByRole("button", { name: "Other 23" })).toBeTruthy();
    expect(pageLink("Previous: Author tracker")).toBe("/journal/2026/authors");
    expect(pageLink("Next: Reading mosaic")).toBe("/journal/2026/mosaic");
    cleanup();
    await expect(JournalPage(props("2026", "publishers", "2"))).rejects.toThrow();
  });

  it("has as many graveyard pages as the graves take", async () => {
    vi.mocked(getGraves).mockResolvedValue(Array.from({ length: 7 }, (_, index) => ({ id: `g${index}`, bookId: `b${index}`, title: `Book ${index}`, dates: null, percent: null, epitaph: null })));
    await show("2026", "graveyard", "2");
    expect(within(screen.getByRole("list", { name: "Graves" })).getAllByRole("button").map((stone) => stone.textContent)).toEqual([expect.stringContaining("Book 6")]);
    await expect(JournalPage(props("2026", "graveyard", "3"))).rejects.toThrow();
  });

  it.each(["2025", "2026"])("says it's %s on every page, in the outer corner", async (year) => {
    setNotebookWidth(WIDE);
    await show(year, "matrix");
    const [left, right] = screen.getAllByRole("region").map((paper) => within(paper).getByText(year));
    expect(left.className).toContain("@4xl:left-3");
    expect(right.className).not.toContain("left-3");
    expect(right.className).toContain("right-3");
  });

  it("shows only the opened page where two don't fit", async () => {
    await show("2026", "favorites");
    expect(papers()).toEqual(["Book of the month"]);
    expect(getMonthFavorites).toHaveBeenCalledWith("user-1", 2026);
    expect(pageLink("Previous: Reading challenges")).toBe("/journal/2026/challenges");
  });

  it("leaves out the sections a past year never used, and its links to them", async () => {
    vi.mocked(describeJournals).mockResolvedValue([{ year: 2025, hidden: ["series", "challenges", "matrix"] }]);
    const { unmount } = await show("2025", "contents");
    const lines = within(screen.getByRole("region", { name: "Contents" })).getAllByRole("link").map((line) => line.textContent);
    expect(lines.filter((line) => /Series|challenges|matrix/.test(line ?? ""))).toEqual([]);
    expect(lines.filter((line) => /Book of the month/.test(line ?? ""))).toHaveLength(1);
    expect(describeJournals).toHaveBeenCalledWith("user-1", [2025], expect.any(Date));
    unmount();
    await expect(JournalPage(props("2025", "matrix"))).rejects.toThrow("redirect /journal/2025/contents");
    await expect(JournalPage(props("2025", "series"))).rejects.toThrow("redirect /journal/2025/contents");
    await expect(JournalPage(props("2025", "challenges", "2"))).rejects.toThrow("redirect /journal/2025/contents");
  });

  it("opens this year's matrix only once it has books to compare", async () => {
    vi.mocked(describeJournals).mockResolvedValue([{ year: 2026, hidden: ["matrix"] }]);
    const { unmount } = await show("2026", "favorites");
    expect(pageLink("Next: Reading statistics")).toBe("/journal/2026/statistics");
    unmount();
    await expect(JournalPage(props("2026", "matrix"))).rejects.toThrow("redirect /journal/2026/contents");
  });

  it("has the series and challenges of a past year only to look at", async () => {
    vi.mocked(getTrackedSeries).mockResolvedValue([{ id: "s1", name: "Dune", bookCount: 2, books: [] }]);
    const { unmount } = await show("2025", "series");
    expect(screen.getByRole("list", { name: "Dune: 2 books, 0 chosen, 0 read" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Dune|Add a series/ })).toBeNull();
    await expectAccessible();
    unmount();
    const card = { id: "c1", kind: "ALPHABET" as const, genre: "" };
    vi.mocked(getStartedCards).mockResolvedValue([card]);
    vi.mocked(getChallenges).mockResolvedValue([{ ...card, look: "TITLES", shape: null, filled: 0, squares: [{ place: 1, asks: "A", read: null }] }]);
    await show("2025", "challenges");
    expect(link("Alphabet challenge 0 of 1")).toBe("/journal/2025/challenges/2");
    expect(screen.queryByRole("button", { name: /Start/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("leaves out what isn't built once deployed", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await show("2026", "contents");
    const built = JOURNAL_SECTIONS.filter(({ isBuilt }) => isBuilt).map(({ title }) => title);
    const lines = within(screen.getByRole("region", { name: "Contents" })).getAllByRole("link");
    expect(lines.map((line) => line.querySelector("span")?.textContent)).toEqual(built);
  });

  describe("the reviews", () => {
    const review = (id: string, title: string) => ({ id, title, authors: ["Ann"], coverUrl: null, genre: null, publishedYear: null, length: null, formats: [], rating: null, spice: null, started: null, finished: "3 Jan", text: null });
    const read = [review("r1", "Emma"), review("r2", "Dune"), review("r3", "Emma")];
    beforeEach(() => {
      vi.mocked(listReviewPages).mockImplementation(async (_user, year) => (year === 2026 ? read.map(({ id, title }) => ({ id, title })) : []));
      vi.mocked(getReviews).mockImplementation(async (_user, ids) => read.filter(({ id }) => ids.includes(id)));
    });

    it("have a page for each finished read, a reread too, and are moved between", async () => {
      await show("2026", "reviews", "r2");
      expect(papers()).toEqual(["Book review of Dune, page 2"]);
      expect(within(screen.getByRole("region", { name: "Book review of Dune, page 2" })).getByText("Ann")).toBeTruthy();
      expect(screen.getByText("· 2")).toBeTruthy();
      expect(pageLink("Previous: Page 1, Emma")).toBe("/journal/2026/reviews/r1");
      expect(pageLink("Next: Page 3, Emma")).toBe("/journal/2026/reviews/r3");
      expect(pageLink("Reading list")).toBe("/journal/2026/reading-list");
      await expectAccessible();
      cleanup();
      await show("2026", "reviews", "r3");
      expect(screen.queryByRole("button", { name: /^Next/ })).toBeNull();
      await expect(generateMetadata(props("2026", "reviews", "r2"))).resolves.toMatchObject({ title: "Dune · Journal 2026 · Inkwell" });
    });

    it("go back to the card of the reading list with their book, when there is one", async () => {
      vi.mocked(listReviewPages).mockResolvedValue(Array.from({ length: 9 }, (_, index) => ({ id: `r${index + 1}`, title: "Emma" })));
      await show("2026", "reviews", "r9");
      expect(pageLink("Reading list")).toBe("/journal/2026/reading-list/2");
      cleanup();
      vi.mocked(describeJournals).mockResolvedValue([{ year: 2026, hidden: ["reading-list"] }]);
      await show("2026", "reviews", "r9");
      expect(screen.queryByRole("button", { name: "Reading list" })).toBeNull();
    });

    it("are opened by the finished books in the other pages' dropdowns, unless turned off", async () => {
      const book = (id: string, readId?: string) => ({ id, readId, title: id, coverUrl: null });
      vi.mocked(getAuthors).mockResolvedValue([{ name: "Ann Lee", count: 1, finished: [book("Emma", "r1")], tbr: [book("Ubik")] }]);
      const hrefs = async () => {
        await show("2026", "authors");
        fireEvent.click(screen.getByRole("button", { name: "Ann Lee 1" }));
        const links = within(await screen.findByRole("dialog", { name: "Ann Lee" })).getAllByRole("link");
        return links.map((one) => one.getAttribute("href"));
      };
      expect(await hrefs()).toEqual(["/journal/2026/reviews/r1", "/books/Ubik"]);
      cleanup();
      vi.mocked(describeJournals).mockResolvedValue([{ year: 2026, hidden: ["reviews"] }]);
      expect(await hrefs()).toEqual(["/books/Emma", "/books/Ubik"]);
    });

    it("start at the year's first, which the contents lead to", async () => {
      await show("2026", "contents");
      expect(link("Book reviews")).toBe("/journal/2026/reviews/r1");
      await expect(JournalPage(props("2026", "reviews"))).rejects.toThrow("redirect /journal/2026/reviews/r1");
    });

    it("go to the year the read was finished in", async () => {
      vi.mocked(findReviewYear).mockResolvedValue(2026);
      await expect(JournalPage(props("2025", "reviews", "r1"))).rejects.toThrow("redirect /journal/2026/reviews/r1");
      expect(findReviewYear).toHaveBeenCalledWith("user-1", "r1");
    });

    it("aren't found for another reader's read, or one not finished", async () => {
      await expect(JournalPage(props("2026", "reviews", "theirs"))).rejects.toThrow("not found");
      await expect(JournalPage(props("2026", "reviews", "r1", "2"))).rejects.toThrow("not found");
    });

    it("are out of the notebook when the reader turned them off", async () => {
      vi.mocked(describeJournals).mockResolvedValue([{ year: 2026, hidden: ["reviews"] }]);
      await expect(JournalPage(props("2026", "reviews", "r1"))).rejects.toThrow("redirect /journal/2026/contents");
    });
  });

  it.each([["2024"], ["2027"], ["02026"], ["2026.0"], ["abc"], ["2026", "nope"], ["2026", "reviews", "2"]])("has no page at %s %s %s", async (year, ...page) => {
    await expect(JournalPage(props(year, ...page.filter(Boolean)))).rejects.toThrow("not found");
  });

  it("names each page in the browser's tab", async () => {
    await expect(generateMetadata(props("2026", "tbr"))).resolves.toMatchObject({ title: "TBR tracker · Journal 2026 · Inkwell" });
    await expect(generateMetadata(props("2026", "nope"))).resolves.toMatchObject({ title: "Journal · Inkwell" });
  });

  it("goes to this year's notebook from /journal, once signed in", async () => {
    await expect(JournalHome()).rejects.toThrow(`redirect /journal/${currentYear(new Date())}`);
    vi.mocked(requireUser).mockRejectedValue(new Error("sign in"));
    await expect(JournalHome()).rejects.toThrow("sign in");
  });
});

describe("the pages to save as images", () => {
  const showImages = async (year: string) => render(await JournalImagesPage({ params: Promise.resolve({ year }) }));
  const names = () => [...document.querySelectorAll<HTMLElement>("[data-image]")].map(({ dataset }) => dataset.name);

  it("has every page of the year but the lists, counted for one page", async () => {
    vi.mocked(isNotebookWide).mockResolvedValue(true);
    vi.mocked(getTrackedSeries).mockResolvedValue(Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, name: `Series ${index}`, bookCount: 3, books: [] })));
    await showImages("2026");
    expect(requireUser).toHaveBeenCalled();
    expect(names().slice(0, 3)).toEqual(["Cover", "Contents", "Reading goals"]);
    // The notebook's cover is around each page but the cover itself.
    expect([...document.querySelectorAll("[data-image]")].filter((it) => !it.querySelector(".bg-big-stone-800")).map((it) => it.getAttribute("data-name"))).toEqual(["Cover"]);
    expect(names()).toContain("Series tracker, page 2");
    expect(names()).toContain("Books by month");
    expect(names()).not.toContain("Reading challenges");
    expect(names()).not.toContain("Reading statistics");
  });

  it("has nothing to add or edit on them, except buttons left out of the image", async () => {
    vi.mocked(getTrackedSeries).mockResolvedValue([{ id: "1", name: "Dune", bookCount: 3, books: [] }]);
    await showImages("2026");
    expect(screen.queryByRole("button", { name: "Edit Dune" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a series" })).toBeNull();
    expect(screen.getByRole("button", { name: "Edit cover" }).dataset.slot).toBe("button");
  });

  it("is only of the reader's own years", async () => {
    await expect(showImages("1999")).rejects.toThrow("not found");
  });
});
