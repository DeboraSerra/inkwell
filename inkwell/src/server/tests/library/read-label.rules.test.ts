import { describe, expect, it } from "vitest";
import { DatePrecision, ReadingStatus } from "@/generated/prisma/enums";
import { formatLongDate, formatPartialDate, readDatesLabel, readTimelineEntry } from "@/server/library/read-label.rules";

const { DAY, MONTH, YEAR } = DatePrecision;
const { WISHLIST, TO_READ, READING, FINISHED, DNF } = ReadingStatus;
const at = (iso: string, precision: DatePrecision = DAY) => ({ date: new Date(`${iso}T00:00:00Z`), precision });

describe("formatPartialDate", () => {
  it.each([
    ["2025-10-05", DAY, "5 Oct 25"],
    ["2025-01-31", DAY, "31 Jan 25"],
    ["2024-10-01", MONTH, "Oct 24"],
    ["2024-01-01", YEAR, "2024"],
    ["2019-12-01", MONTH, "Dec 19"],
    ["2005-03-01", MONTH, "Mar 05"],
    ["2000-01-01", YEAR, "2000"],
  ] as const)("shows %s at %s precision as %j", (iso, precision, text) => {
    expect(formatPartialDate(at(iso, precision))).toBe(text);
  });

  it("reads the stored UTC day, whatever the time zone", () => {
    expect(formatPartialDate({ date: new Date("2025-03-01T00:00:00Z"), precision: DAY })).toBe("1 Mar 25");
  });
});

describe("readDatesLabel", () => {
  const start = at("2025-10-05");
  const end = at("2025-11-12");

  it.each([
    ["Reading", READING, { started: start }, "5 Oct 25"],
    ["Finished with both dates", FINISHED, { started: start, ended: end }, "5 Oct 25 – 12 Nov 25"],
    ["Finished with no start", FINISHED, { ended: at("2025-11-01", MONTH) }, "Nov 25"],
    ["Finished with only a start", FINISHED, { started: start }, "5 Oct 25"],
    ["DNF with both dates", DNF, { started: start, ended: at("2025-10-20") }, "Started 5 Oct 25 · Stopped 20 Oct 25"],
    ["DNF with only a start", DNF, { started: start }, "Started 5 Oct 25"],
    ["DNF with only a stop", DNF, { ended: at("2024-01-01", YEAR) }, "Stopped 2024"],
    ["DNF with a year-only start", DNF, { started: at("2019-01-01", YEAR) }, "Started 2019"],
    ["Reading since a year alone", READING, { started: at("2019-01-01", YEAR) }, "2019"],
    ["Finished in a year alone", FINISHED, { ended: at("2019-01-01", YEAR) }, "2019"],
    ["a year-only finished read", FINISHED, { started: at("2019-01-01", YEAR), ended: at("2019-03-01", MONTH) }, "2019 – Mar 19"],
    ["a finished read across two years", FINISHED, { started: at("2018-01-01", YEAR), ended: at("2019-01-01", YEAR) }, "2018 – 2019"],
  ] as const)("labels %s", (_name, status, read, label) => {
    expect(readDatesLabel(status, read)).toBe(label);
  });

  it.each([READING, FINISHED, DNF])("says nothing for a %s read with no dates", (status) => {
    expect(readDatesLabel(status, {})).toBeUndefined();
  });

  it.each([WISHLIST, TO_READ])("shows no dates on %s, even with an earlier read", (status) => {
    expect(readDatesLabel(status, { started: start, ended: end })).toBeUndefined();
  });

  it("says nothing without a read", () => {
    expect(readDatesLabel(FINISHED, null)).toBeUndefined();
  });
});

describe("formatLongDate", () => {
  const on = (iso: string, precision: DatePrecision) => ({ date: new Date(`${iso}T00:00:00Z`), precision });

  it.each([
    [on("2026-11-20", DatePrecision.DAY), "20 November 2026"],
    [on("2024-03-01", DatePrecision.MONTH), "March 2024"],
    [on("2019-01-01", DatePrecision.YEAR), "2019"],
  ])("writes %o out at its precision", (date, label) => {
    expect(formatLongDate(date)).toBe(label);
  });

  it("can leave the year off", () => {
    expect(formatLongDate(on("2025-10-05", DatePrecision.DAY), false)).toBe("5 October");
  });
});

describe("readTimelineEntry", () => {
  const on = (iso: string, precision: DatePrecision = DatePrecision.DAY) => ({ date: new Date(`${iso}T00:00:00Z`), precision });

  it.each([
    ["the current read", { outcome: null, started: on("2026-11-20") }, { badge: "Reading", dates: "Started 20 November 2026" }],
    ["a read in one year", { outcome: "FINISHED" as const, started: on("2025-10-05"), ended: on("2025-11-02") }, { badge: "Finished", dates: "5 October → 2 November 2025", duration: "29 days" }],
    ["a read on consecutive days", { outcome: "FINISHED" as const, started: on("2025-12-13"), ended: on("2025-12-16") }, { badge: "Finished", dates: "13 December → 16 December 2025", duration: "4 days" }],
    ["a read across a month", { outcome: "FINISHED" as const, started: on("2025-02-28"), ended: on("2025-03-01") }, { badge: "Finished", dates: "28 February → 1 March 2025", duration: "2 days" }],
    ["a read across years", { outcome: "FINISHED" as const, started: on("2024-12-20"), ended: on("2025-01-03") }, { badge: "Finished", dates: "20 December 2024 → 3 January 2025", duration: "15 days" }],
    ["a read known by month", { outcome: "FINISHED" as const, started: on("2025-03-01", DatePrecision.MONTH), ended: on("2025-04-01", DatePrecision.MONTH) }, { badge: "Finished", dates: "March → April 2025" }],
    ["a read known by year", { outcome: "FINISHED" as const, started: on("2019-01-01", DatePrecision.YEAR), ended: on("2019-01-01", DatePrecision.YEAR) }, { badge: "Finished", dates: "2019" }],
    ["a read with only its end", { outcome: "FINISHED" as const, ended: on("2019-01-01", DatePrecision.YEAR) }, { badge: "Finished", dates: "2019" }],
    ["a read given up", { outcome: "DNF" as const, started: on("2024-03-01", DatePrecision.MONTH) }, { badge: "DNF", dates: "Started March 2024" }],
    ["a read given up on a known day", { outcome: "DNF" as const, ended: on("2026-11-20") }, { badge: "DNF", dates: "Stopped 20 November 2026" }],
    ["a read finished the day it started", { outcome: "FINISHED" as const, started: on("2025-06-01"), ended: on("2025-06-01") }, { badge: "Finished", dates: "1 June → 1 June 2025", duration: "1 day" }],
    ["a read with no dates", { outcome: "FINISHED" as const }, { badge: "Finished" }],
  ])("shows %s", (_name, read, entry) => {
    expect(readTimelineEntry(read)).toEqual({ dates: undefined, duration: undefined, ...entry });
  });
});
