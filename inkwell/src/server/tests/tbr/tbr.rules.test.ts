import { describe, expect, it } from "vitest";
import { BookFormat, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import { canTransition, changeFormats, initialState } from "@/server/library/status.rules";
import { dayIn, tbrChange, tbrEffect, tbrTotals, tbrYear, uncountedBooks } from "@/server/tbr/tbr.rules";
import type { ReadingState } from "@/types/library.type";
import type { TrackedTbrRow } from "@/types/tbr.type";

const { WISHLIST, TO_READ, READING, FINISHED, DNF } = ReadingStatus;
const { EBOOK, PHYSICAL, AUDIO } = BookFormat;
const STATUSES = Object.values(ReadingStatus);
const state = (status: ReadingStatus, ...formats: BookFormat[]): ReadingState => ({ status, formats });

// Every pair of lists that touches the TBR. The others need no row.
const REASONS: Partial<Record<`${ReadingStatus}>${ReadingStatus}`, TbrReason>> = {
  "TO_READ>READING": TbrReason.STARTED,
  "TO_READ>FINISHED": TbrReason.FINISHED,
  "TO_READ>DNF": TbrReason.STOPPED,
  "TO_READ>WISHLIST": TbrReason.WISHLIST,
  "WISHLIST>TO_READ": TbrReason.ADDED,
  "READING>TO_READ": TbrReason.BACK,
  "FINISHED>TO_READ": TbrReason.BACK,
  "DNF>TO_READ": TbrReason.BACK,
};

describe("tbrChange", () => {
  const pairs = STATUSES.flatMap((from) => STATUSES.map((to) => [from, to] as const));

  it.each(pairs)("from %s to %s", (from, to) => {
    const formats = (status: ReadingStatus) => (status === WISHLIST ? [] : [EBOOK]);
    const reason = REASONS[`${from}>${to}`];
    expect(tbrChange(state(from, ...formats(from)), state(to, ...formats(to)))).toEqual(
      reason ? { formatsBefore: from === TO_READ ? [EBOOK] : [], formatsAfter: to === TO_READ ? [EBOOK] : [], reason } : null,
    );
  });

  it("has a row for every move the status rules allow to or from the TBR", () => {
    for (const other of [READING, FINISHED, DNF]) {
      expect(canTransition(state(TO_READ, EBOOK), other)).toBe(true);
      expect(tbrChange(state(TO_READ, EBOOK), state(other, EBOOK))).not.toBeNull();
      expect(canTransition(state(other, EBOOK), TO_READ)).toBe(true);
      expect(tbrChange(state(other, EBOOK), state(TO_READ, EBOOK))).not.toBeNull();
    }
  });

  it("adds a new book only if it starts on the TBR", () => {
    expect(tbrChange(null, initialState([PHYSICAL, EBOOK]))).toEqual({ formatsBefore: [], formatsAfter: [EBOOK, PHYSICAL], reason: "ADDED" });
    expect(tbrChange(null, initialState([]))).toBeNull();
    for (const status of [READING, FINISHED, DNF]) expect(tbrChange(null, initialState([EBOOK], status))).toBeNull();
  });

  it("removes a book only if it was on the TBR", () => {
    expect(tbrChange(state(TO_READ, AUDIO), null)).toEqual({ formatsBefore: [AUDIO], formatsAfter: [], reason: "REMOVED" });
    for (const status of [READING, FINISHED, DNF]) expect(tbrChange(state(status, EBOOK), null)).toBeNull();
    expect(tbrChange(state(WISHLIST), null)).toBeNull();
    expect(tbrChange(null, null)).toBeNull();
  });

  it("follows a book's formats", () => {
    const change = (from: ReadingState, ...formats: BookFormat[]) => tbrChange(from, changeFormats(from, formats));
    const owned = state(TO_READ, EBOOK);
    expect(change(owned, EBOOK, AUDIO)).toEqual({ formatsBefore: [EBOOK], formatsAfter: [EBOOK, AUDIO], reason: "FORMATS" });
    expect(change(state(TO_READ, EBOOK, AUDIO), AUDIO)).toEqual({ formatsBefore: [EBOOK, AUDIO], formatsAfter: [AUDIO], reason: "FORMATS" });
    expect(change(owned, PHYSICAL)?.reason).toBe("FORMATS");
    expect(change(state(WISHLIST), PHYSICAL)?.reason).toBe("ADDED");
    expect(change(owned)?.reason).toBe("WISHLIST");
    expect(change(state(FINISHED, EBOOK), EBOOK, AUDIO)).toBeNull();
  });

  it("needs no row for the same formats, in another order or twice", () => {
    expect(tbrChange(state(TO_READ, EBOOK, AUDIO), state(TO_READ, AUDIO, EBOOK, AUDIO))).toBeNull();
  });
});

describe("tbrEffect", () => {
  it("counts a book in two formats in each, and once in all", () => {
    expect(tbrEffect({ formatsBefore: [], formatsAfter: [EBOOK, AUDIO] })).toEqual({ ALL: 1, EBOOK: 1, PHYSICAL: 0, AUDIO: 1 });
    expect(tbrEffect({ formatsBefore: [EBOOK, AUDIO], formatsAfter: [] })).toEqual({ ALL: -1, EBOOK: -1, PHYSICAL: 0, AUDIO: -1 });
  });

  it("changes only the formats when the book stays", () => {
    expect(tbrEffect({ formatsBefore: [EBOOK], formatsAfter: [EBOOK, PHYSICAL] })).toEqual({ ALL: 0, EBOOK: 0, PHYSICAL: 1, AUDIO: 0 });
    expect(tbrEffect({ formatsBefore: [EBOOK], formatsAfter: [AUDIO] })).toEqual({ ALL: 0, EBOOK: -1, PHYSICAL: 0, AUDIO: 1 });
  });

  it("adds up to the shelf after any run of changes", () => {
    const steps: (ReadingState | null)[] = [
      null,
      state(WISHLIST),
      state(TO_READ, EBOOK),
      state(TO_READ, EBOOK, PHYSICAL),
      state(READING, EBOOK, PHYSICAL),
      state(READING, PHYSICAL),
      state(TO_READ, PHYSICAL),
      state(DNF, PHYSICAL),
      state(TO_READ, PHYSICAL, AUDIO),
      null,
    ];
    const total = { ALL: 0, EBOOK: 0, PHYSICAL: 0, AUDIO: 0 };
    for (const [index, after] of steps.slice(1).entries()) {
      const change = tbrChange(steps[index], after);
      if (change) for (const [key, value] of Object.entries(tbrEffect(change))) total[key as keyof typeof total] += value;
      const on = after?.status === TO_READ ? after.formats : [];
      const has = (format: BookFormat) => Number(on.includes(format));
      expect(total).toEqual({ ALL: Number(on.length > 0), EBOOK: has(EBOOK), PHYSICAL: has(PHYSICAL), AUDIO: has(AUDIO) });
    }
  });
});

describe("dayIn", () => {
  const now = new Date("2026-12-31T23:30:00Z");

  it("is the reader's own day, either side of midnight", () => {
    expect(dayIn("Europe/Berlin", now)).toEqual(new Date("2027-01-01"));
    expect(dayIn("America/Los_Angeles", now)).toEqual(new Date("2026-12-31"));
    expect(dayIn("Pacific/Kiritimati", new Date("2026-12-31T09:00:00Z"))).toEqual(new Date("2026-12-31"));
  });

  it("is UTC's without a timezone, or with one this server doesn't know", () => {
    expect(dayIn(null, now)).toEqual(new Date("2026-12-31"));
    expect(dayIn("Mars/Olympus", now)).toEqual(new Date("2026-12-31"));
  });
});

describe("uncountedBooks", () => {
  const onShelf = (id: string, ...formats: BookFormat[]) => ({ id, ...state(TO_READ, ...formats) });
  const row = (userBookId: string | null, formatsBefore: BookFormat[], formatsAfter: BookFormat[]) => ({ userBookId, formatsBefore, formatsAfter });
  const counted = (books: ReturnType<typeof uncountedBooks>) => books.map(({ userBookId, formats }) => row(userBookId, [], formats));

  it("counts every book on the TBR when nothing was recorded yet", () => {
    expect(uncountedBooks([], [onShelf("a", EBOOK), onShelf("b", EBOOK, AUDIO)])).toEqual([
      { userBookId: "a", formats: [EBOOK] },
      { userBookId: "b", formats: [EBOOK, AUDIO] },
    ]);
  });

  it.each([
    ["a book added since", [row("a", [], [EBOOK])], [onShelf("a", EBOOK)], []],
    ["a book that left before the count", [row("a", [EBOOK], [])], [], [{ userBookId: "a", formats: [EBOOK] }]],
    ["one that left and came back", [row("a", [EBOOK], []), row("a", [], [EBOOK])], [onShelf("a", EBOOK)], [{ userBookId: "a", formats: [EBOOK] }]],
    ["one that gained a format", [row("a", [EBOOK], [EBOOK, AUDIO])], [onShelf("a", EBOOK, AUDIO)], [{ userBookId: "a", formats: [EBOOK] }]],
    ["two removed, one of them added since", [row(null, [], [EBOOK]), row(null, [EBOOK], []), row(null, [EBOOK], [])], [], [{ userBookId: null, formats: [EBOOK] }]],
  ])("%s", (_name, rows, shelf, expected) => {
    const books = uncountedBooks(rows, shelf);
    expect(books).toEqual(expected);
    const all = [...rows, ...counted(books)];
    expect(tbrTotals(all)).toEqual(tbrTotals(shelf.map((book) => row(book.id, [], book.formats))));
    // Running it again finds nothing.
    expect(uncountedBooks(all, shelf)).toEqual([]);
  });
});

it("tbrTotals adds up the books, and each format", () => {
  const rows = [
    { formatsBefore: [], formatsAfter: [EBOOK, AUDIO] },
    { formatsBefore: [], formatsAfter: [EBOOK] },
    { formatsBefore: [EBOOK], formatsAfter: [] },
  ];
  expect(tbrTotals(rows)).toEqual({ ALL: 1, EBOOK: 1, PHYSICAL: 0, AUDIO: 1 });
});

describe("tbrYear", () => {
  const now = new Date("2027-04-10");
  const row = (id: string | null, date: string, reason: TbrReason, got?: string, precision: "DAY" | "MONTH" | "YEAR" = "DAY"): TrackedTbrRow => {
    const isIn = reason === TbrReason.ADDED || reason === TbrReason.BACK || reason === TbrReason.COUNTED;
    return {
      userBookId: id,
      date: new Date(date),
      reason,
      formatsBefore: isIn ? [] : [EBOOK],
      formatsAfter: isIn ? [EBOOK] : [],
      acquired: got ? { date: new Date(got), precision } : null,
    };
  };
  const { ADDED, STARTED, BACK, COUNTED, REMOVED } = TbrReason;
  const counted = (count: number) => Array.from({ length: count }, (_, index) => row(`old-${index}`, "2026-12-27", COUNTED, "2026-12-02"));
  // Each month as "initial +added -removed =total".
  const months = (rows: TrackedTbrRow[], year = 2027) =>
    tbrYear(rows, year, now).months.map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);

  it("carries each month's total to the next, and leaves out those to come", () => {
    const rows = [...counted(5), row("a", "2027-01-05", ADDED), row("b", "2027-03-01", ADDED), row("a", "2027-03-02", STARTED)];
    expect(months(rows)).toEqual(["5 +1 -0 =6", "6 +0 -0 =6", "6 +1 -1 =6", "6 +0 -0 =6", ...Array(8).fill(null)]);
  });

  it("begins with the books counted, which were never added, and has no month before", () => {
    expect(months([...counted(5), row("old-0", "2026-12-30", STARTED)], 2026)).toEqual([...Array(11).fill(null), "5 +0 -1 =4"]);
    expect(months(counted(5), 2025)).toEqual(Array(12).fill(null));
  });

  it("counts a book added and started in the same month, one that comes back, and a removed one", () => {
    const rows = [...counted(1), row("a", "2027-01-02", ADDED), row("a", "2027-01-20", STARTED), row("a", "2027-02-03", BACK), row(null, "2027-02-10", REMOVED)];
    expect(months(rows).slice(0, 3)).toEqual(["1 +1 -1 =1", "1 +1 -1 =1", "1 +0 -0 =1"]);
  });

  it("adds a book in the month the reader got it", () => {
    const rows = [...counted(1), row("a", "2027-03-20", ADDED, "2027-01-15"), row("b", "2027-03-20", ADDED, "2027-02-01", "MONTH")];
    expect(months(rows).slice(0, 3)).toEqual(["1 +1 -0 =2", "2 +1 -0 =3", "3 +0 -0 =3"]);
  });

  it("begins with a book got before the recording did", () => {
    const rows = [...counted(1), row("a", "2027-03-20", ADDED, "2020-05-01")];
    expect(months(rows, 2026).at(-1)).toBe("2 +0 -0 =2");
    expect(months(rows)[2]).toBe("2 +0 -0 =2");
  });

  it.each([
    ["isn't known", undefined],
    ["is only a year", row("a", "2027-03-20", ADDED, "2027-01-01", "YEAR").acquired],
    ["is after today", row("a", "2027-03-20", ADDED, "2027-05-01").acquired],
  ])("adds it in the month it was added to Inkwell when the date %s", (_name, acquired) => {
    const rows = [...counted(1), { ...row("a", "2027-03-20", ADDED), acquired: acquired ?? null }];
    expect(months(rows).slice(0, 3)).toEqual(["1 +0 -0 =1", "1 +0 -0 =1", "1 +1 -0 =2"]);
  });

  it("never has a book on the TBR twice, or gone before it came", () => {
    // Given away in February, and bought again in March with its first date kept.
    const again = [row("a", "2026-12-28", ADDED, "2026-12-28"), row("a", "2027-02-01", TbrReason.WISHLIST), row("a", "2027-03-01", ADDED, "2026-12-28")];
    expect(months(again).slice(0, 3)).toEqual(["1 +0 -0 =1", "1 +0 -1 =0", "0 +1 -0 =1"]);
    // Started in January, with a date in February written later.
    const late = [row("a", "2027-01-05", ADDED, "2027-02-01"), row("a", "2027-01-08", STARTED)];
    expect(months(late).slice(0, 2)).toEqual(["0 +1 -1 =0", "0 +0 -0 =0"]);
  });

  it("changes no number for a new format", () => {
    const formats = { ...row("old-0", "2027-01-05", TbrReason.FORMATS), formatsAfter: [EBOOK, AUDIO] };
    expect(months([...counted(2), formats])[0]).toBe("2 +0 -0 =2");
  });

  it("counts each format alone: a book in two is in both, and once in all", () => {
    const rows: TrackedTbrRow[] = [
      ...counted(2),
      { ...row("a", "2027-01-05", ADDED), formatsAfter: [EBOOK, AUDIO] },
      { ...row("b", "2027-01-06", ADDED), formatsAfter: [PHYSICAL] },
      { ...row("b", "2027-02-01", TbrReason.FORMATS), formatsBefore: [PHYSICAL], formatsAfter: [PHYSICAL, AUDIO] },
      { ...row("b", "2027-02-09", TbrReason.FORMATS), formatsBefore: [PHYSICAL, AUDIO], formatsAfter: [PHYSICAL] },
      { ...row("a", "2027-03-01", STARTED), formatsBefore: [EBOOK, AUDIO] },
    ];
    const of = (view: "ALL" | BookFormat) =>
      tbrYear(rows, 2027, now, view).months.slice(0, 3).map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);
    expect(of("ALL")).toEqual(["2 +2 -0 =4", "4 +0 -0 =4", "4 +0 -1 =3"]);
    expect(of(EBOOK)).toEqual(["2 +1 -0 =3", "3 +0 -0 =3", "3 +0 -1 =2"]);
    expect(of(PHYSICAL)).toEqual(["0 +1 -0 =1", "1 +0 -0 =1", "1 +0 -0 =1"]);
    expect(of(AUDIO)).toEqual(["0 +1 -0 =1", "1 +1 -1 =1", "1 +0 -1 =0"]);
  });

  it("ends on the number the rows add up to, whatever the dates", () => {
    const rows = [...counted(4), row("a", "2027-02-20", ADDED, "2015-01-01"), row("b", "2027-04-10", ADDED), row("old-1", "2027-05-01", STARTED)];
    expect(tbrYear(rows, 2027, now).months[3]?.total).toBe(tbrTotals(rows).ALL);
  });

  it("is empty with no rows, and in a year to come", () => {
    expect(tbrYear([], 2027, now)).toEqual({ began: null, isCurrent: true, months: Array(12).fill(null) });
    expect(tbrYear(counted(1), 2028, now)).toEqual({ began: "2026-12", isCurrent: false, months: Array(12).fill(null) });
  });
});
