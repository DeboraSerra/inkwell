import { describe, expect, it } from "vitest";
import { dayIn, daysIn, readerDay } from "@/server/auth/reader-day.rules";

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

  it("follows the clocks when they change", () => {
    // Lisbon is at UTC in winter, and an hour ahead from 28 March 2027.
    expect(dayIn("Europe/Lisbon", new Date("2027-03-27T23:30:00Z"))).toEqual(new Date("2027-03-27"));
    expect(dayIn("Europe/Lisbon", new Date("2027-03-28T23:30:00Z"))).toEqual(new Date("2027-03-29"));
  });
});

describe("daysIn", () => {
  it("gives the day of any moment", () => {
    const toDay = daysIn("America/Sao_Paulo");
    expect(toDay(new Date("2027-01-01T02:59:00Z"))).toEqual(new Date("2026-12-31"));
    expect(toDay(new Date("2027-01-01T03:00:00Z"))).toEqual(new Date("2027-01-01"));
  });
});

describe("readerDay", () => {
  const now = new Date("2026-12-31T23:30:00Z");

  it("is by the reader's timezone, and UTC's with none or no reader", () => {
    expect(readerDay({ timeZone: "Europe/Berlin" }, now)).toEqual(new Date("2027-01-01"));
    expect(readerDay({ timeZone: null }, now)).toEqual(new Date("2026-12-31"));
    expect(readerDay(null, now)).toEqual(new Date("2026-12-31"));
  });
});
