import { describe, expect, it } from "vitest";
import { BookFormat, ReadingStatus, TbrReason } from "@/generated/prisma/enums";
import { canTransition, changeFormats, initialState } from "@/server/library/status.rules";
import { tbrChange, tbrEffect, tbrHistory, tbrTotals, tbrYear, uncountedBooks } from "@/server/tbr/tbr.rules";
import type { ReadingState } from "@/types/library.type";
import type { ReadBook, TrackedTbrRow } from "@/types/tbr.type";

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

const readBook = (index: number, formats: BookFormat[], acquired: ReadBook["acquired"], addedAt: Date, started: Date): ReadBook => ({
  userBookId: `read-${index}`,
  formats,
  acquired,
  addedAt,
  reads: [{ started: { date: started, precision: "DAY" } }],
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
      addedAt: id ? new Date(date) : null,
    };
  };
  const { ADDED, STARTED, BACK, COUNTED, REMOVED } = TbrReason;
  const counted = (count: number) => Array.from({ length: count }, (_, index) => row(`old-${index}`, "2026-12-27", COUNTED, "2026-12-02"));
  // Each month as "initial +added -removed =total".
  const months = (rows: TrackedTbrRow[], year = 2027) =>
    tbrYear(tbrHistory(rows, [], now), year).map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);

  it("carries each month's total to the next, and leaves out those to come", () => {
    const rows = [...counted(5), row("a", "2027-01-05", ADDED), row("b", "2027-03-01", ADDED), row("a", "2027-03-02", STARTED)];
    expect(months(rows)).toEqual(["5 +1 -0 =6", "6 +0 -0 =6", "6 +1 -1 =6", "6 +0 -0 =6", ...Array(8).fill(null)]);
  });

  it("adds the books counted when the reader got them, and has no month before the first", () => {
    const rows = [row("early", "2026-12-27", COUNTED, "2026-10-09"), ...counted(4), row("old-0", "2026-12-30", STARTED)];
    expect(months(rows, 2026)).toEqual([...Array(9).fill(null), "0 +1 -0 =1", "1 +0 -0 =1", "1 +4 -1 =4"]);
    expect(months(rows, 2025)).toEqual(Array(12).fill(null));
  });

  it.each([
    ["only a year", row("a", "2026-12-27", COUNTED, "2024-01-01", "YEAR").acquired],
    ["after the count", row("a", "2026-12-27", COUNTED, "2027-02-01").acquired],
    ["unknown", null],
  ])("adds a counted book in the month it was added to Inkwell when its date is %s", (_name, acquired) => {
    const rows = [{ ...row("a", "2026-12-27", COUNTED), acquired, addedAt: new Date("2026-11-09") }];
    expect(months(rows, 2026).slice(9)).toEqual([null, "0 +1 -0 =1", "1 +0 -0 =1"]);
  });

  it("has a counted book since deleted there from the start", () => {
    const rows = [row(null, "2026-12-27", COUNTED), row("a", "2026-12-27", COUNTED, "2026-11-02"), row(null, "2027-01-04", REMOVED)];
    expect(months(rows, 2026).slice(9)).toEqual([null, "1 +1 -0 =2", "2 +0 -0 =2"]);
    expect(months(rows)[0]).toBe("2 +0 -1 =1");
  });

  it("counts a book added and started in the same month, one that comes back, and a removed one", () => {
    const rows = [...counted(1), row("a", "2027-01-02", ADDED), row("a", "2027-01-20", STARTED), row("a", "2027-02-03", BACK), row(null, "2027-02-10", REMOVED)];
    expect(months(rows).slice(0, 3)).toEqual(["1 +1 -1 =1", "1 +1 -1 =1", "1 +0 -0 =1"]);
  });

  it("adds a book in the month the reader got it", () => {
    const rows = [...counted(1), row("a", "2027-03-20", ADDED, "2027-01-15"), row("b", "2027-03-20", ADDED, "2027-02-01", "MONTH")];
    expect(months(rows).slice(0, 3)).toEqual(["1 +1 -0 =2", "2 +1 -0 =3", "3 +0 -0 =3"]);
  });

  it("adds a book got before the recording in its own month", () => {
    const rows = [...counted(1), row("a", "2027-03-20", ADDED, "2020-05-01")];
    expect(months(rows, 2020)[4]).toBe("0 +1 -0 =1");
    expect(months(rows, 2026).at(-1)).toBe("1 +1 -0 =2");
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
      tbrYear(tbrHistory(rows, [], now), 2027, view).slice(0, 3).map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);
    expect(of("ALL")).toEqual(["2 +2 -0 =4", "4 +0 -0 =4", "4 +0 -1 =3"]);
    expect(of(EBOOK)).toEqual(["2 +1 -0 =3", "3 +0 -0 =3", "3 +0 -1 =2"]);
    expect(of(PHYSICAL)).toEqual(["0 +1 -0 =1", "1 +0 -0 =1", "1 +0 -0 =1"]);
    expect(of(AUDIO)).toEqual(["0 +2 -0 =2", "2 +0 -1 =1", "1 +0 -1 =0"]);
  });

  describe("a format added to a book already on the TBR", () => {
    const formats = (id: string, date: string, formatsBefore: BookFormat[], formatsAfter: BookFormat[]): TrackedTbrRow => ({ ...row(id, date, TbrReason.FORMATS), formatsBefore, formatsAfter });
    const audio = (rows: TrackedTbrRow[], year = 2027) =>
      tbrYear(tbrHistory(rows, [], now), year, AUDIO).map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);

    it("is in January's first number when the book came before, in the month it was got", () => {
      const rows = [row("a", "2026-12-27", COUNTED, "2026-11-09"), formats("a", "2027-01-05", [EBOOK], [EBOOK, AUDIO])];
      expect(audio(rows)[0]).toBe("1 +0 -0 =1");
      expect(audio(rows, 2026).slice(10)).toEqual(["0 +1 -0 =1", "1 +0 -0 =1"]);
    });

    it("counts once when it's taken away and put back", () => {
      const rows = [row("a", "2026-12-27", COUNTED, "2026-11-09"), formats("a", "2027-01-05", [EBOOK], [EBOOK, AUDIO]), formats("a", "2027-02-05", [EBOOK, AUDIO], [EBOOK]), formats("a", "2027-03-05", [EBOOK], [EBOOK, AUDIO])];
      expect(audio(rows).slice(0, 3)).toEqual(["1 +0 -0 =1", "1 +0 -1 =0", "0 +1 -0 =1"]);
    });

    it("counts from when the book came back, if it had left", () => {
      const rows = [row("a", "2026-12-27", COUNTED, "2026-11-09"), row("a", "2026-12-28", STARTED), row("a", "2027-02-01", TbrReason.BACK), formats("a", "2027-03-05", [EBOOK], [AUDIO])];
      expect(audio(rows).slice(0, 3)).toEqual(["0 +0 -0 =0", "0 +1 -0 =1", "1 +0 -0 =1"]);
      expect(tbrYear(tbrHistory(rows, [], now), 2027, EBOOK)[2]).toMatchObject({ initial: 1, removed: 1, total: 0 });
    });
  });

  it("ends on the number the rows add up to, whatever the dates", () => {
    const rows = [...counted(4), row("a", "2027-02-20", ADDED, "2015-01-01"), row("b", "2027-04-10", ADDED), row("old-1", "2027-05-01", STARTED)];
    expect(tbrYear(tbrHistory(rows, [], now), 2027)[3]?.total).toBe(tbrTotals(rows).ALL);
  });

  it("is empty with no rows, and in a year to come", () => {
    expect(months([])).toEqual(Array(12).fill(null));
    expect(months(counted(1), 2028)).toEqual(Array(12).fill(null));
  });

  describe("books read with no row to say so", () => {
    const day = (date: string, precision: "DAY" | "MONTH" | "YEAR" = "DAY") => ({ date: new Date(date), precision });
    const book = (got: string | null, reads: ReadBook["reads"], more: Partial<ReadBook> = {}): ReadBook => ({
      userBookId: "read",
      formats: [EBOOK],
      acquired: got ? day(got) : null,
      addedAt: new Date("2026-11-09"),
      reads,
      ...more,
    });
    const numbers = (books: ReadBook[], rows = counted(1), year = 2026) =>
      tbrYear(tbrHistory(rows, books, now), year).map((month) => month && `${month.initial} +${month.added} -${month.removed} =${month.total}`);

    it("came when the reader got them, and left when they started them", () => {
      expect(numbers([book("2026-09-03", [{ started: day("2026-11-20"), ended: day("2026-12-01") }])]).slice(7)).toEqual([
        null, "0 +1 -0 =1", "1 +0 -0 =1", "1 +0 -1 =0", "0 +1 -0 =1",
      ]);
    });

    it("left at the end of the read when the start isn't known, and at the first of several", () => {
      const reads = [{ started: day("2026-12-05") }, { started: day("2026-01-01", "YEAR"), ended: day("2026-10-02") }];
      expect(numbers([book("2026-09-03", reads)]).slice(8)).toEqual(["0 +1 -0 =1", "1 +0 -1 =0", "0 +0 -0 =0", "0 +1 -0 =1"]);
    });

    it.each([
      ["read before the reader got it", book("2026-10-10", [{ started: day("2026-10-02") }])],
      ["started the day they got it", book("2026-10-10", [{ started: day("2026-10-10") }])],
      ["read on an unknown day", book("2026-10-10", [{}])],
      ["read in an unknown month", book("2026-10-10", [{ ended: day("2026-01-01", "YEAR") }])],
      ["read before it was added, with no date it was got", book(null, [{ ended: day("2026-08-01") }])],
      ["read after today", book("2026-10-10", [{ started: day("2027-06-01") }])],
      ["counted on the TBR", book("2026-10-10", [{ started: day("2026-11-01") }], { userBookId: "old-0" })],
    ])("were never there if %s", (_name, read) => {
      expect(numbers([read]).slice(9)).toEqual([null, null, "0 +1 -0 =1"]);
    });

    it("were there before a recorded return, but not twice", () => {
      const back = [...counted(1), row("read", "2027-02-03", BACK)];
      expect(numbers([book("2026-11-03", [{ started: day("2026-12-05") }])], back).slice(10)).toEqual(["0 +1 -0 =1", "1 +1 -1 =1"]);
      // Its only known read came after it was back.
      expect(numbers([book("2026-11-03", [{ started: day("2027-03-05") }])], back).slice(10)).toEqual([null, "0 +1 -0 =1"]);
    });
  });

  it("marks the months up to the count as estimates, and none of a reader's own recording", () => {
    const estimates = (rows: TrackedTbrRow[], year: number) => tbrYear(tbrHistory(rows, [], now), year).map((month) => month?.isEstimate);
    const rows = [row("old", "2026-12-27", COUNTED, "2026-11-02"), row("a", "2027-01-05", ADDED)];
    expect(estimates(rows, 2026).slice(9)).toEqual([undefined, true, true]);
    expect(estimates(rows, 2027).slice(0, 5)).toEqual([false, false, false, false, undefined]);
    // Never counted: only what was got before the first row is worked out.
    const fresh = [row("a", "2027-01-05", ADDED, "2026-12-02")];
    expect([estimates(fresh, 2026).at(-1), estimates(fresh, 2027)[0]]).toEqual([true, false]);
  });

  it("goes from year to year with no jump and never below zero, up to the shelf", () => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    const date = () => new Date(Date.UTC(2024, random(39), 1 + random(28)));
    for (let run = 0; run < 200; run++) {
      const formats = () => [[EBOOK], [PHYSICAL], [EBOOK, AUDIO]][random(3)];
      const got = () => (random(4) ? { date: date(), precision: (["DAY", "MONTH", "YEAR"] as const)[random(3)] } : null);
      const rows = Array.from({ length: 8 }, (_, index) => ({ ...row(`${index}`, "2026-12-27", COUNTED), formatsAfter: formats(), acquired: got(), addedAt: date() }));
      const left = rows.slice(0, 3).map((there, index) => ({ ...there, ...row(`${index}`, `2027-0${index + 1}-04`, STARTED), formatsBefore: there.formatsAfter }));
      const books = Array.from({ length: 6 }, (_, index) => readBook(index, formats(), got(), date(), date()));
      const history = tbrHistory([...rows, ...left], books, now);
      for (const view of ["ALL", EBOOK, PHYSICAL, AUDIO] as const) {
        const all = [2024, 2025, 2026, 2027].flatMap((year) => tbrYear(history, year, view)).filter((month) => month !== null);
        for (const [index, month] of all.entries()) {
          expect(month.total).toBeGreaterThanOrEqual(0);
          if (index > 0) expect(month.initial).toBe(all[index - 1].total);
        }
        expect(all.at(-1)?.total).toBe(tbrTotals([...rows, ...left])[view]);
      }
    }
  });
});
