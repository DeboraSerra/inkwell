import { describe, expect, it } from "vitest";
import { authorBreakdown, bestStreak, calendarDays, currentStreak, finishedByMonth, firstLogYear, formatBreakdown, genreBreakdown, journalYears, lastSevenDays, latestStreak, monthAfter, monthBefore, monthDates, monthWeeks, openingMonth, pageTotal, sortByLatestStart, wholePercent, yearOptions } from "@/server/stats/stats.rules";

const book = (id: string, added: string, started: string | null) => ({
  id,
  addedAt: new Date(added),
  startedAt: started ? new Date(started) : null,
});

describe("sortByLatestStart", () => {
  it("puts the most recently started first, then undated ones by newest added", () => {
    const sorted = sortByLatestStart([
      book("old-start", "2026-01-05", "2026-03-01"),
      book("no-start-old", "2025-01-01", null),
      book("new-start", "2024-01-01", "2026-11-01"),
      book("no-start-new", "2026-10-01", null),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["new-start", "old-start", "no-start-new", "no-start-old"]);
  });

  it("breaks a tie on the start by newest added, then by id", () => {
    const sorted = sortByLatestStart([
      book("b", "2026-01-01", "2026-05-01"),
      book("c", "2026-02-01", "2026-05-01"),
      book("a", "2026-01-01", "2026-05-01"),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual(["c", "a", "b"]);
  });

  it("doesn't change the list it's given", () => {
    const books = [book("a", "2026-01-01", null), book("b", "2026-02-01", null)];
    sortByLatestStart(books);
    expect(books.map(({ id }) => id)).toEqual(["a", "b"]);
  });
});

describe("the reading streak", () => {
  it.each([
    [[], null, 0],
    [["2026-12-26"], "2026-12-26", 1],
    // Across a month and a year.
    [["2027-01-01", "2026-12-31", "2026-12-30"], "2027-01-01", 3],
    [["2026-12-26", "2026-12-24", "2026-12-23"], "2026-12-26", 1],
  ])("of %j ends on %s and is %i long", (days, lastDay, length) => {
    expect(latestStreak(days)).toMatchObject({ lastDay, length });
  });

  it("goes on through a day not read yet, and ends after one missed", () => {
    const streak = latestStreak(["2026-12-26", "2026-12-25"]);
    expect(["2026-12-26", "2026-12-27", "2026-12-28"].map((today) => currentStreak(streak, today))).toEqual([2, 2, 0]);
    expect(currentStreak(latestStreak([]), "2026-12-26")).toBe(0);
  });

  it("shows the seven days up to today, read or not", () => {
    const week = lastSevenDays(latestStreak(["2026-12-26", "2026-12-24", "2026-12-19"]), "2026-12-26");
    expect(week.map(({ day }) => day.slice(8))).toEqual(["20", "21", "22", "23", "24", "25", "26"]);
    expect(week.filter(({ read }) => read).map(({ day }) => day)).toEqual(["2026-12-24", "2026-12-26"]);
  });
});

describe("bestStreak", () => {
  it.each([
    ["no days", [], 0],
    ["one day", ["2026-05-01"], 1],
    ["an earlier run longer than the latest", ["2026-05-09", "2026-05-08", "2026-03-03", "2026-03-02", "2026-03-01"], 3],
    ["two equal runs", ["2026-05-09", "2026-05-08", "2026-03-02", "2026-03-01"], 2],
    ["a day missed", ["2026-05-05", "2026-05-03"], 1],
    ["a run over two months", ["2026-03-01", "2026-02-28"], 2],
    ["another year's days only", ["2027-01-02", "2027-01-01", "2025-12-31"], 0],
  ])("%s", (_name, days, best) => {
    expect(bestStreak(days, 2026)).toBe(best);
  });

  it("counts a run over New Year by each year's own days", () => {
    const days = ["2027-01-03", "2027-01-02", "2027-01-01", "2026-12-31", "2026-12-30"];
    expect([bestStreak(days, 2026), bestStreak(days, 2027)]).toEqual([2, 3]);
  });
});

describe("months", () => {
  it.each([
    ["2026-12", "2026-12-31"],
    ["2026-02", "2026-02-28"],
    ["2028-02", "2028-02-29"],
  ])("%s ends on %s", (month, last) => {
    expect(monthDates(month)).toEqual({ month, from: new Date(`${month}-01`), to: new Date(last) });
  });

  it("goes back and on across a year", () => {
    expect([monthBefore("2027-01"), monthAfter("2026-12"), monthBefore("2026-03")]).toEqual(["2026-12", "2027-01", "2026-02"]);
  });

  it("lays a month out in weeks from Sunday", () => {
    // December 2026 starts on a Tuesday and ends on a Thursday.
    const weeks = monthWeeks("2026-12");
    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0].slice(0, 3)).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
    expect(weeks[4].slice(3)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    // February 2026 fills four weeks exactly, with no days around it.
    expect(monthWeeks("2026-02").flat()).toEqual(Array.from({ length: 28 }, (_, day) => `2026-02-${String(day + 1).padStart(2, "0")}`));
    // A leap February, and a month over six weeks.
    expect(monthWeeks("2028-02").at(-1)?.slice(0, 5)).toEqual(["2028-02-27", "2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02"]);
    expect(monthWeeks("2026-08")).toHaveLength(6);
  });
});

describe("calendarDays", () => {
  const book = (id: string, title: string, read: string[], finished: string[] = []) => ({
    id,
    title,
    coverUrl: null,
    read: read.map((day) => new Date(day)),
    finished: finished.map((day) => new Date(day)),
  });
  const shown = (id: string, title: string, finished: boolean) => ({ id, title, coverUrl: null, finished });

  it("has each book once a day, the finished ones first", () => {
    expect(
      calendarDays([
        book("e", "Emma", ["2026-12-05", "2026-12-04"]),
        book("d", "Dune", ["2026-12-05", "2026-12-05"]),
        book("h", "The Hobbit", ["2026-12-05"], ["2026-12-05"]),
      ]),
    ).toEqual([
      { day: "2026-12-04", books: [shown("e", "Emma", false)] },
      { day: "2026-12-05", books: [shown("h", "The Hobbit", true), shown("d", "Dune", false), shown("e", "Emma", false)] },
    ]);
  });

  it("leaves out a finish on a day that wasn't logged as read", () => {
    expect(calendarDays([book("d", "Dune", [], ["2026-12-16"])])).toEqual([]);
  });
});

describe("finishedByMonth", () => {
  it("has all twelve months, with a reread counted again", () => {
    const read = (readId: string, id: string, day: string) => ({
      endedAt: new Date(day),
      book: { readId, id, title: id, coverUrl: null },
    });
    const months = finishedByMonth(2026, [read("1", "dune", "2026-01-31"), read("2", "emma", "2026-10-01"), read("3", "dune", "2026-10-31")]);
    expect(months.map(({ month }) => month)).toEqual(
      ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"].map((month) => `2026-${month}`),
    );
    expect(months.map(({ books }) => books.map(({ readId }) => readId))).toEqual([["1"], [], [], [], [], [], [], [], [], ["2", "3"], [], []]);
  });
});

describe("formatBreakdown", () => {
  it("counts a book in each of its formats, but once in the total", () => {
    expect(formatBreakdown([["PHYSICAL", "AUDIO"], ["PHYSICAL"], ["AUDIO", "EBOOK", "PHYSICAL"], []])).toEqual({
      finished: 4,
      parts: [
        { format: "EBOOK", count: 1 },
        { format: "AUDIO", count: 2 },
        { format: "PHYSICAL", count: 3 },
        { format: null, count: 1 },
      ],
    });
  });

  it("leaves out formats with no books", () => {
    expect(formatBreakdown([["EBOOK"]])).toEqual({ finished: 1, parts: [{ format: "EBOOK", count: 1 }] });
    expect(formatBreakdown([])).toEqual({ finished: 0, parts: [] });
  });
});

describe("genreBreakdown", () => {
  it("puts the most read first, ties by name, and adds up the rest with the books with none", () => {
    const reads = ["Romance", "Mystery", "Romance", "Thriller", null, "Children", "Fantasy", "Thriller", "Poetry", "Poetry", "Poetry", "Sci-Fi"];
    expect(genreBreakdown(reads)).toEqual({
      finished: 12,
      parts: [
        { genre: "Poetry", count: 3 },
        { genre: "Romance", count: 2 },
        { genre: "Thriller", count: 2 },
        { genre: "Children", count: 1 },
        { genre: null, count: 4 },
      ],
      other: ["Fantasy", "Mystery", "Sci-Fi", null],
    });
  });

  it("has no \"Other\" when every read is in a genre shown", () => {
    expect(genreBreakdown(["Romance"])).toEqual({ finished: 1, parts: [{ genre: "Romance", count: 1 }], other: [] });
    expect(genreBreakdown([])).toEqual({ finished: 0, parts: [], other: [] });
  });
});

describe("authorBreakdown", () => {
  it("counts a book for each author, the most read first and ties by name", () => {
    const reads = [["Terry Pratchett", "Neil Gaiman"], ["Neil Gaiman"], ["Terry Pratchett"], ["Neil Gaiman"], ["Agatha Christie"], ["Agatha Christie"], []];
    expect(authorBreakdown(reads)).toEqual({
      authors: [
        { name: "Neil Gaiman", count: 3 },
        { name: "Agatha Christie", count: 2 },
        { name: "Terry Pratchett", count: 2 },
      ],
      more: 0,
    });
  });

  it("leaves out authors with a single read", () => {
    expect(authorBreakdown([["Sara Gruen"], ["Nora Roberts"], ["Nora Roberts"]])).toEqual({
      authors: [{ name: "Nora Roberts", count: 2 }],
      more: 0,
    });
  });

  it("joins the ways a name is written, as on the first read, once a book", () => {
    const reads = [["J.R.R. Tolkien"], ["Tolkien, J. R. R."], ["J. R. R. Tolkien", "J R R Tolkien"]];
    expect(authorBreakdown(reads)).toEqual({ authors: [{ name: "J.R.R. Tolkien", count: 3 }], more: 0 });
  });

  it("shows 8 and counts the rest", () => {
    const { authors, more } = authorBreakdown(Array.from({ length: 21 }, (_, i) => [`Author ${Math.floor(i / 2)}`]));
    expect(authors).toHaveLength(8);
    expect(more).toBe(2);
  });
});

describe("journalYears", () => {
  const now = new Date("2026-12-19");
  const read = (startedAt: string | null, endedAt: string | null) => ({
    startedAt: startedAt ? new Date(startedAt) : null,
    endedAt: endedAt ? new Date(endedAt) : null,
  });

  it("skips years with no books, and has each one once", () => {
    expect(journalYears([read("2026-01-02", "2026-02-01"), read("2021-05-01", "2021-05-03"), read(null, "2021-01-01"), read("2023-03-01", null)], now)).toEqual([2021, 2023, 2026]);
  });

  it("has the next year from 20 December", () => {
    expect(journalYears([read("2024-05-01", null)], new Date("2026-12-20"))).toEqual([2024, 2026, 2027]);
  });

  it("starts a new notebook on 1 January, and keeps last year's only if it has books", () => {
    const newYear = new Date("2027-01-01");
    expect(journalYears([read("2026-12-30", null)], newYear)).toEqual([2026, 2027]);
    expect(journalYears([], newYear)).toEqual([2027]);
  });

  it("has this year with no books", () => {
    expect(journalYears([], now)).toEqual([2026]);
    expect(journalYears([read(null, null)], now)).toEqual([2026]);
  });
});

describe("yearOptions", () => {
  const june = new Date("2026-06-01");

  it.each([
    [new Date("2024-05-01"), june, [2026, 2025, 2024]],
    [null, june, [2026]],
    [new Date("2024-05-01"), new Date("2026-12-19T23:59:59Z"), [2026, 2025, 2024]],
    [new Date("2025-05-01"), new Date("2026-12-20"), [2027, 2026, 2025]],
    [null, new Date("2026-12-20"), [2027, 2026]],
    // A date ahead of today doesn't hide this year.
    [new Date("2027-01-01"), june, [2026]],
  ])("from %s at %s is %j", (first, now, years) => {
    expect(yearOptions(first, now)).toEqual(years);
  });
});

describe("firstLogYear", () => {
  it.each([
    [new Date("2024-03-01"), "2026-06-15T12:00:00Z", 2024],
    [null, "2026-06-15T12:00:00Z", 2026],
    // Next year is open for goals by then, but not for logging.
    [null, "2026-12-27T12:00:00Z", 2026],
    // The day before can be logged on 1 January, and only then.
    [null, "2027-01-01T23:59:59Z", 2026],
    [null, "2027-01-02T00:00:00Z", 2027],
    [new Date("2024-03-01"), "2027-01-01T12:00:00Z", 2024],
  ])("from %s at %s is %i", (first, now, year) => {
    expect(firstLogYear(first, new Date(now))).toBe(year);
  });
});

describe("openingMonth", () => {
  it.each([[2026, "2026-06"], [2025, "2025-12"], [2027, "2027-01"]])("for %i is %s", (year, month) => {
    expect(openingMonth(year, new Date("2026-06-15"))).toBe(month);
  });
});

describe("wholePercent", () => {
  it("rounds down, but not a whole number that fell short in a sum", () => {
    expect([19.9, 45.3 - 30.3, 0].map(wholePercent)).toEqual([19, 15, 0]);
  });
});

describe("pageTotal", () => {
  const read = (title: string, pageCount: number | null) => ({ book: { id: title, title, coverUrl: null }, pageCount });

  it("adds the pages of each read, a reread's again", () => {
    expect(pageTotal([read("a", 300), read("b", 120), read("a", 300)])).toEqual({ finished: 3, pages: 720, missing: [] });
  });

  it("lists the books with no page count, each once and by title", () => {
    const total = pageTotal([read("Emma", null), read("a", 300), read("Dune", 0), read("Emma", null)]);
    expect(total).toMatchObject({ finished: 4, pages: 300 });
    expect(total.missing.map(({ title }) => title)).toEqual(["Dune", "Emma"]);
  });

  it("is nothing with no reads", () => {
    expect(pageTotal([])).toEqual({ finished: 0, pages: 0, missing: [] });
  });
});
